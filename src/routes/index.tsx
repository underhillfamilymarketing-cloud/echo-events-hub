import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  LockKeyhole,
  LogOut,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  clearEditorSession,
  createEditorSession,
  fetchEventsInRange,
  fetchUpcomingEvents,
  readEditorSession,
  searchEvents,
  type EventRow,
} from "@/lib/events";
import { PROJECTS } from "@/lib/projects";
import {
  cleanText,
  dayNumber,
  daysInMonth,
  formatDayMonth,
  monthLabel,
  pluralEvents,
  todayISO,
} from "@/lib/date-utils";
import { DayRow } from "@/components/DayRow";
import { EventCard } from "@/components/EventCard";
import { EventDetails } from "@/components/EventDetails";
import { LaunchIntro } from "@/components/LaunchIntro";
import { MonthGrid } from "@/components/MonthGrid";
import { ProjectFilter } from "@/components/ProjectFilter";
import { ProjectLogo } from "@/components/ProjectLogo";
import { EventSheet } from "@/components/EventSheet";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { prepareTelegramMiniApp } from "@/lib/telegram-mini-app";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ECHO Events — спільний календар подій агенції" },
      {
        name: "description",
        content:
          "Спільний календар подій ECHO Marketing: додавайте, редагуйте та шукайте події по проєктах із будь-якого пристрою.",
      },
      { property: "og:title", content: "ECHO Events — спільний календар подій" },
      {
        property: "og:description",
        content: "Календар подій агенції ECHO Marketing з фільтрами за проєктами та пошуком.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EchoEvents,
});

type Tab = "calendar" | "search" | "upcoming";

const PASSWORD_DIGITS = 4;
const DAY_END_MINUTES = 24 * 60;

function eventTimeMinutes(event: EventRow): number {
  if (!event.event_time) return DAY_END_MINUTES;
  const [hours = "0", minutes = "0"] = event.event_time.split(":");
  return Number(hours) * 60 + Number(minutes);
}

function compareEventsByStart(a: EventRow, b: EventRow) {
  const byDate = a.event_date.localeCompare(b.event_date);
  if (byDate !== 0) return byDate;
  return eventTimeMinutes(a) - eventTimeMinutes(b);
}

function isUpcomingEvent(event: EventRow, now: Date, today: string) {
  if (event.event_date > today) return true;
  if (event.event_date < today) return false;
  if (!event.event_time) return true;
  return eventTimeMinutes(event) >= now.getHours() * 60 + now.getMinutes();
}

function EchoEvents() {
  const qc = useQueryClient();
  const today = todayISO();
  const now = new Date();

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState<"days" | "grid">("days");
  const [tab, setTab] = useState<Tab>("calendar");
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [term, setTerm] = useState("");
  const [debounced, setDebounced] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetDate, setSheetDate] = useState(today);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [viewing, setViewing] = useState<EventRow | null>(null);
  const [editAfterAuth, setEditAfterAuth] = useState<EventRow | null>(null);
  const [introVisible, setIntroVisible] = useState(true);
  const [scrollDay, setScrollDay] = useState<string | null>(today);

  const days = useMemo(() => daysInMonth(year, month), [year, month]);
  const rangeFrom = days[0] ?? today;
  const rangeTo = days[days.length - 1] ?? today;

  const monthQuery = useQuery({
    queryKey: ["events", rangeFrom, rangeTo],
    queryFn: () => fetchEventsInRange(rangeFrom, rangeTo),
  });

  const upcomingQuery = useQuery({
    queryKey: ["events-upcoming", today],
    queryFn: () => fetchUpcomingEvents(today, 20),
  });

  useEffect(() => prepareTelegramMiniApp(), []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  const searchQuery = useQuery({
    queryKey: ["events-search", debounced],
    queryFn: () => searchEvents(debounced),
    enabled: debounced.trim().length > 1,
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      void qc.invalidateQueries();
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [qc]);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/meta/instagram-sync", { method: "POST" })
      .then((response) => {
        if (!response.ok) throw new Error(`Event sync returned ${response.status}`);
        return response.json() as Promise<{
          result?: { inserted?: number; updated?: number };
        }>;
      })
      .then((result) => {
        const changes = result.result;
        if (cancelled || (!changes?.inserted && !changes?.updated)) return;
        void qc.invalidateQueries();
      })
      .catch(() => {
        // Pool sync is best effort; saved calendar data remains available.
      });
    return () => {
      cancelled = true;
    };
  }, [qc]);

  useEffect(() => {
    let cancelled = false;
    void readEditorSession().then((authorized) => {
      if (!cancelled) setIsAuthorized(authorized);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const hideIntro = useCallback(() => setIntroVisible(false), []);

  const matchesProject = (e: EventRow) =>
    selectedProjects.length === 0 || selectedProjects.includes(e.project);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, EventRow[]>();
    for (const e of monthQuery.data ?? []) {
      if (!matchesProject(e)) continue;
      const list = map.get(e.event_date) ?? [];
      list.push(e);
      map.set(e.event_date, list);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monthQuery.data, selectedProjects]);

  const searchResults = useMemo(() => {
    const projectMatches = PROJECTS.filter((p) =>
      p.name.toLowerCase().includes(debounced.trim().toLowerCase()),
    ).map((p) => p.id);
    const base = searchQuery.data ?? [];
    const extra = (upcomingQuery.data ?? []).filter((e) => projectMatches.includes(e.project));
    const merged = [...base, ...extra].filter(
      (e, i, arr) => arr.findIndex((x) => x.id === e.id) === i,
    );
    return merged.filter(matchesProject).sort(compareEventsByStart);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery.data, upcomingQuery.data, debounced, selectedProjects]);

  const upcoming = useMemo(
    () =>
      (upcomingQuery.data ?? [])
        .filter(matchesProject)
        .filter((event) => isUpcomingEvent(event, now, today))
        .sort(compareEventsByStart),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [upcomingQuery.data, selectedProjects, today],
  );

  const monthEvents = useMemo(() => monthQuery.data ?? [], [monthQuery.data]);

  const projectCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of monthEvents) counts.set(e.project, (counts.get(e.project) ?? 0) + 1);
    return counts;
  }, [monthEvents]);

  const shownCount = monthEvents.filter(matchesProject).length;

  // Scroll once the wanted day is on the page; the calendar itself opens on today.
  useEffect(() => {
    if (!scrollDay) return;
    const row = document.getElementById(`day-${scrollDay}`);
    if (!row) return;
    row.scrollIntoView({ block: "center" });
    setScrollDay(null);
  }, [scrollDay, monthQuery.data, view, tab]);

  // With nothing left this month, the list ends with the next event under its own date.
  const nextEvent = upcoming[0];
  const showNextEvent =
    nextEvent && days.includes(today) && nextEvent.event_date.slice(0, 7) > today.slice(0, 7);

  const showCalendar = () => {
    setTerm("");
    setDebounced("");
    setTab("calendar");
  };

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
    setScrollDay(null);
    showCalendar();
    window.scrollTo({ top: 0 });
  };

  const goToDay = (iso: string) => {
    setYear(Number(iso.slice(0, 4)));
    setMonth(Number(iso.slice(5, 7)) - 1);
    showCalendar();
    setView("days");
    setScrollDay(iso);
  };

  const changeView = (next: "days" | "grid") => {
    showCalendar();
    setView(next);
  };

  const openAdd = (iso: string) => {
    if (!isAuthorized) {
      setAuthOpen(true);
      return;
    }
    setEditing(null);
    setSheetDate(iso);
    setSheetOpen(true);
  };

  const startEditing = (event: EventRow) => {
    setEditing(event);
    setSheetDate(event.event_date);
    setSheetOpen(true);
  };

  /** Editors go straight to the form; viewers get a read-only card. */
  const openEvent = (event: EventRow) => {
    if (isAuthorized) startEditing(event);
    else setViewing(event);
  };

  const requestEdit = (event: EventRow) => {
    setViewing(null);
    setEditAfterAuth(event);
    setAuthOpen(true);
  };

  const toggleProject = (id: string) =>
    setSelectedProjects((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
    );

  const handleAuthorized = () => {
    setIsAuthorized(true);
    setAuthOpen(false);
    if (editAfterAuth) startEditing(editAfterAuth);
    setEditAfterAuth(null);
  };

  const cancelAuth = () => {
    setAuthOpen(false);
    setEditAfterAuth(null);
  };

  const handleLogout = () => {
    setIsAuthorized(false);
    showCalendar();
    setSheetOpen(false);
    setFiltersOpen(false);
    void clearEditorSession();
  };

  const isSearching = tab === "search" || (term.trim().length > 1 && tab !== "upcoming");

  return (
    <div className="app-shell-bg min-h-screen">
      <div className="mx-auto flex w-full max-w-7xl lg:gap-6 lg:px-6 lg:py-6">
        {/* Desktop sidebar */}
        <aside className="hidden w-80 shrink-0 flex-col gap-4 lg:flex">
          <div className="surface-card p-4">
            <div className="flex items-center justify-between">
              <BrandLockup size="desktop" />
              <ThemeToggle />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Спільний календар подій агенції. Зміни бачать усі, миттєво.
            </p>
            {isAuthorized ? (
              <button
                type="button"
                onClick={() => openAdd(today)}
                className="action-bg mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-bold"
              >
                <Plus className="size-5" /> Нова подія
              </button>
            ) : null}
          </div>

          <section className="surface-card p-4">
            <h2 className="mb-3 text-sm font-extrabold text-muted-foreground">Проєкти</h2>
            <ProjectFilter
              vertical
              counts={projectCounts}
              selected={selectedProjects}
              onToggle={toggleProject}
              onReset={() => setSelectedProjects([])}
            />
          </section>

          <section className="surface-card p-4">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-muted-foreground">
              <Sparkles className="size-4" /> Найближчі
            </h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-muted-foreground">Найближчих подій немає</p>
            ) : (
              <div className="flex flex-col gap-2">
                {upcoming.slice(0, 8).map((e) => (
                  <EventCard key={e.id} event={e} showDate onClick={() => openEvent(e)} />
                ))}
              </div>
            )}
          </section>
        </aside>

        {/* Main */}
        <main className="mobile-main min-w-0 flex-1 lg:pb-0">
          <header className="calendar-topbar">
            <div className="flex items-center justify-between gap-3 py-2.5 lg:py-4">
              <div className="lg:hidden">
                <BrandLockup size="mobile" />
              </div>
              <div className="hidden lg:block">
                <h1 className="font-display text-2xl font-bold">
                  <span className="gradient-text">ECHO</span> Events
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isAuthorized ? "Режим редагування" : "Режим перегляду"}
                  {monthQuery.isSuccess ? ` · ${pluralEvents(shownCount)}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={isAuthorized ? handleLogout : () => setAuthOpen(true)}
                  className={cn("bar-button", !isAuthorized && "action-bg border-transparent")}
                >
                  {isAuthorized ? (
                    <LogOut className="size-4" />
                  ) : (
                    <LockKeyhole className="size-4" />
                  )}
                  {isAuthorized ? "Вийти" : "Редагувати"}
                </button>
                <button
                  type="button"
                  onClick={() => goToDay(todayISO())}
                  className="bar-button max-lg:hidden"
                >
                  Сьогодні
                </button>
                <div className="view-switch" role="group" aria-label="Вигляд календаря">
                  <button
                    type="button"
                    onClick={() => changeView("days")}
                    aria-label="Режим по днях"
                    aria-pressed={view === "days"}
                    title="Режим по днях"
                  >
                    <List className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeView("grid")}
                    aria-label="Режим сітки"
                    aria-pressed={view === "grid"}
                    title="Режим сітки"
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border py-2 lg:py-3">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Попередній місяць"
                className="month-nav-button"
              >
                <ChevronLeft className="size-5" />
              </button>
              <h2 className="month-title">{monthLabel(year, month)}</h2>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Наступний місяць"
                className="month-nav-button"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>

            <div className="hidden pb-4 lg:block">
              <SearchInput
                value={term}
                onChange={(value) => {
                  setTerm(value);
                  setTab("calendar");
                }}
              />
            </div>

            <div className="pb-2 lg:hidden">
              <ProjectFilter
                selected={selectedProjects}
                onToggle={toggleProject}
                onReset={() => setSelectedProjects([])}
              />
            </div>
          </header>

          <div className="px-3.5 pt-3.5 lg:px-0 lg:pt-4">
            {isSearching ? (
              <div className="flex flex-col gap-2.5">
                <div className="lg:hidden">
                  <SearchInput value={term} onChange={setTerm} />
                </div>
                {debounced.trim().length < 2 ? (
                  <EmptyState text="Введіть щонайменше 2 символи для пошуку" />
                ) : searchQuery.isFetching && !searchQuery.data ? (
                  <EmptyState text="Шукаємо…" />
                ) : searchResults.length === 0 ? (
                  <EmptyState text="Нічого не знайдено" />
                ) : (
                  searchResults.map((e) => (
                    <EventCard key={e.id} event={e} showDate onClick={() => openEvent(e)} />
                  ))
                )}
              </div>
            ) : tab === "upcoming" ? (
              <div className="flex flex-col gap-2.5">
                {upcoming.length === 0 ? (
                  <EmptyState text="Найближчих подій немає" />
                ) : (
                  upcoming.map((e) => (
                    <EventCard key={e.id} event={e} showDate onClick={() => openEvent(e)} />
                  ))
                )}
              </div>
            ) : monthQuery.isPending ? (
              <EmptyState text="Завантажуємо події…" />
            ) : monthQuery.isError && !monthQuery.data ? (
              <EmptyState text="Не вдалося завантажити події">
                <button
                  type="button"
                  onClick={() => void monthQuery.refetch()}
                  className="bar-button mx-auto mt-4"
                >
                  Спробувати ще раз
                </button>
              </EmptyState>
            ) : view === "days" ? (
              <div className="flex flex-col gap-2.5">
                {days.map((iso) => (
                  <DayRow
                    key={iso}
                    iso={iso}
                    events={eventsByDay.get(iso) ?? []}
                    isToday={iso === today}
                    canEdit={isAuthorized}
                    onAdd={openAdd}
                    onOpen={openEvent}
                  />
                ))}
                {showNextEvent ? (
                  <button
                    type="button"
                    onClick={() => goToDay(nextEvent.event_date)}
                    className="day-card flex w-full items-center gap-3 text-left"
                  >
                    <span className="day-number">
                      {dayNumber(nextEvent.event_date)}
                      <span className="text-[0.7rem]">
                        {formatDayMonth(nextEvent.event_date).split(" ")[1]?.slice(0, 3)}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-muted-foreground">Наступна подія</span>
                      <span className="line-clamp-2 font-bold">{cleanText(nextEvent.title)}</span>
                    </span>
                    <ProjectLogo id={nextEvent.project} />
                    <ArrowRight className="size-5 shrink-0" />
                  </button>
                ) : null}
              </div>
            ) : (
              <MonthGrid
                year={year}
                month={month}
                eventsByDay={eventsByDay}
                todayIso={today}
                canEdit={isAuthorized}
                onAdd={openAdd}
                onOpen={openEvent}
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="mobile-bottom-nav lg:hidden">
        <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-1">
          <NavButton
            active={tab === "calendar" && !isSearching}
            icon={<CalendarDays className="size-5" />}
            label="Календар"
            onClick={() =>
              // A second tap on the open calendar returns to today.
              tab === "calendar" && !isSearching ? goToDay(todayISO()) : showCalendar()
            }
          />
          <NavButton
            active={tab === "search"}
            icon={<Search className="size-5" />}
            label="Пошук"
            onClick={() => setTab("search")}
          />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => openAdd(today)}
              aria-label="Додати подію"
              className="action-bg -mt-6 grid size-16 place-items-center rounded-full shadow-glow transition-transform active:scale-95"
            >
              {isAuthorized ? <Plus className="size-7" /> : <LockKeyhole className="size-7" />}
            </button>
          </div>
          <NavButton
            active={tab === "upcoming"}
            icon={<Sparkles className="size-5" />}
            label="Найближчі"
            onClick={() => setTab("upcoming")}
          />
          <NavButton
            active={filtersOpen || selectedProjects.length > 0}
            icon={<SlidersHorizontal className="size-5" />}
            label={selectedProjects.length ? `Проєкти (${selectedProjects.length})` : "Проєкти"}
            onClick={() => setFiltersOpen(true)}
          />
        </div>
      </nav>

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-3xl bg-card">
          <SheetHeader className="text-left">
            <SheetTitle className="text-xl font-extrabold">Фільтр за проєктами</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-safe">
            <ProjectFilter
              vertical
              counts={projectCounts}
              selected={selectedProjects}
              onToggle={toggleProject}
              onReset={() => setSelectedProjects([])}
            />
            <div className="mt-4">
              <ThemeToggle showLabel />
            </div>
            <div className="sticky -bottom-6 -mb-6 bg-card pb-6 pt-4">
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
              >
                <Check className="size-4" />
                Готово
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <EventDetails event={viewing} onClose={() => setViewing(null)} onEdit={requestEdit} />

      {authOpen ? <AuthGate onAuthorized={handleAuthorized} onCancel={cancelAuth} /> : null}

      {isAuthorized ? (
        <EventSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          date={sheetDate}
          event={editing}
          onSaved={() => void qc.invalidateQueries()}
        />
      ) : null}

      {introVisible ? <LaunchIntro onDone={hideIntro} /> : null}
    </div>
  );
}

function AuthGate({ onAuthorized, onCancel }: { onAuthorized: () => void; onCancel: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const passwordProgress = Math.min(password.length, PASSWORD_DIGITS);
  const hasInput = password.length > 0;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createEditorSession(password);
      setError("");
      onAuthorized();
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Не вдалося відкрити редагування");
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      onKeyDown={(event) => event.key === "Escape" && onCancel()}
      className="auth-backdrop fixed inset-0 z-50 grid place-items-center bg-scrim px-4 py-10"
    >
      <form
        onSubmit={submit}
        className={cn(
          "auth-card w-full max-w-sm rounded-2xl border border-border/60 bg-card p-6 shadow-float",
          error ? "auth-card-error" : "",
        )}
      >
        <div className="mb-5 flex items-center gap-3">
          <span
            className={cn(
              "auth-lock gradient-bg grid size-12 place-items-center rounded-2xl text-primary-foreground shadow-glow",
              hasInput ? "auth-lock-active" : "",
              passwordProgress === PASSWORD_DIGITS ? "auth-lock-ready" : "",
            )}
          >
            <span className="auth-lock-ring" aria-hidden />
            <span className="auth-spark auth-spark-a" aria-hidden />
            <span className="auth-spark auth-spark-b" aria-hidden />
            <LockKeyhole className="size-6" />
          </span>
          <div>
            <h1 className="font-display text-xl font-bold">
              <span className="gradient-text">ECHO</span> Events
            </h1>
            <p className="text-sm text-muted-foreground">Доступ до календаря</p>
          </div>
        </div>

        <div className="mb-4 grid grid-cols-4 gap-2" aria-hidden>
          {Array.from({ length: PASSWORD_DIGITS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "auth-digit h-2 rounded-full bg-elevated",
                index < passwordProgress ? "auth-digit-filled" : "",
              )}
            />
          ))}
        </div>

        <label htmlFor="site-password" className="mb-2 block text-sm font-semibold">
          Пароль
        </label>
        <input
          id="site-password"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={password}
          disabled={submitting}
          onChange={(event) => {
            setPassword(event.target.value);
            if (error) setError("");
          }}
          className={cn(
            "w-full rounded-xl border border-input bg-elevated px-4 py-3.5 text-base outline-none focus:border-primary",
            hasInput ? "auth-input-active" : "",
            error ? "auth-input-error" : "",
          )}
          autoFocus
        />
        {error ? <p className="mt-2 text-sm font-semibold text-destructive">{error}</p> : null}
        <button
          type="submit"
          disabled={submitting || !password}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-xl bg-primary font-bold text-primary-foreground disabled:opacity-40"
        >
          {submitting ? "Перевіряємо…" : "Увійти"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl border border-border bg-elevated font-semibold text-muted-foreground"
        >
          Скасувати
        </button>
      </form>
    </div>
  );
}

function SearchInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Пошук подій"
        placeholder="Пошук: назва, проєкт, локація, опис"
        className="h-12 w-full rounded-xl border border-input bg-card pl-12 pr-12 text-base outline-none placeholder:text-muted-foreground focus:border-foreground"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Очистити пошук"
          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground"
        >
          <X className="size-5" />
        </button>
      )}
    </div>
  );
}

function NavButton({
  active,
  icon,
  label,
  onClick,
}: {
  active: boolean;
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-[4.5rem] min-w-0 flex-col items-center justify-center gap-1.5 text-[0.7rem] font-bold",
        active ? "text-brand-4" : "text-muted-foreground",
      )}
    >
      {icon}
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

function EmptyState({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-elevated px-6 py-12 text-center font-semibold text-muted-foreground">
      {text}
      {children}
    </div>
  );
}

function BrandLockup({ size }: { size: "desktop" | "mobile" }) {
  return (
    <div className="flex items-center gap-2.5" aria-label="ECHO Marketing">
      <img
        src="/icon-192.png"
        alt=""
        className={cn("rounded-xl", size === "desktop" ? "size-10" : "size-9")}
      />
      <div
        className={cn(
          "font-display font-bold leading-none",
          size === "desktop" ? "text-lg" : "hidden text-sm min-[360px]:block",
        )}
      >
        <span className="gradient-text">ECHO</span>
        <span className="block pt-1 font-sans text-[0.7rem] font-bold text-muted-foreground">
          Events
        </span>
      </div>
    </div>
  );
}
