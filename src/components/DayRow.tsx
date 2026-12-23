import { Plus } from "lucide-react";
import type { ReactNode } from "react";
import type { EventRow } from "@/lib/events";
import { EventCard } from "./EventCard";
import {
  dayNumber,
  formatDayMonth,
  pluralEvents,
  weekdayIndex,
  WEEKDAYS_SHORT,
} from "@/lib/date-utils";
import { cn } from "@/lib/utils";

type Props = {
  iso: string;
  events: EventRow[];
  isToday: boolean;
  isPast?: boolean;
  canEdit?: boolean;
  onAdd: (iso: string) => void;
  onOpen: (event: EventRow) => void;
  children?: ReactNode;
};

export function DayRow({
  iso,
  events,
  isToday,
  isPast = false,
  canEdit = false,
  onAdd,
  onOpen,
  children,
}: Props) {
  return (
    <section id={`day-${iso}`} className="day-row" aria-label={formatDayMonth(iso)}>
      <header className={cn("day-date", isPast && "text-muted-foreground")}>
        <span className={cn("day-number", isToday && "day-number-today")}>{dayNumber(iso)}</span>
        <span className="text-sm font-bold">{WEEKDAYS_SHORT[weekdayIndex(iso)]}</span>
      </header>

      <div className="min-w-0">
        <div
          className={cn(
            "flex min-h-11 items-center justify-between gap-3",
            events.length === 1 && !isToday && !canEdit && "hidden",
          )}
        >
          <p className="text-sm font-semibold text-muted-foreground">
            {isToday ? <span className="mr-2 font-extrabold text-today">Сьогодні</span> : null}
            {pluralEvents(events.length)}
          </p>
          {canEdit ? (
            <button
              type="button"
              onClick={() => onAdd(iso)}
              aria-label="Додати подію"
              title="Додати подію"
              className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-card hover:border-foreground"
            >
              <Plus className="size-5" />
            </button>
          ) : null}
        </div>
        {events.length > 0 ? (
          <div className="mt-1 flex flex-col gap-2">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onClick={() => onOpen(event)} />
            ))}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}
