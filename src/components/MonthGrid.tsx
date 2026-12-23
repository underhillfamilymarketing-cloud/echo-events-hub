import { useState, type CSSProperties } from "react";
import type { EventRow } from "@/lib/events";
import { getProject } from "@/lib/projects";
import {
  WEEKDAYS_SHORT,
  cleanText,
  dayNumber,
  daysInMonth,
  formatDayMonth,
  formatTime,
  pluralEvents,
  weekdayIndex,
} from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { DayRow } from "./DayRow";
import { ProjectLogo } from "./ProjectLogo";

type Props = {
  year: number;
  month: number;
  eventsByDay: Map<string, EventRow[]>;
  todayIso: string;
  canEdit?: boolean;
  onAdd: (iso: string) => void;
  onOpen: (event: EventRow) => void;
};

const VISIBLE_EVENTS = 3;

export function MonthGrid({
  year,
  month,
  eventsByDay,
  todayIso,
  canEdit = false,
  onAdd,
  onOpen,
}: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const days = daysInMonth(year, month);
  const lead = weekdayIndex(days[0] ?? `${year}-01-01`);
  const trail = (7 - ((lead + days.length) % 7)) % 7;
  const selected = picked && days.includes(picked) ? picked : null;

  const selectDay = (iso: string) => {
    // An empty day in edit mode goes straight to the form, as it always has.
    if (canEdit && (eventsByDay.get(iso)?.length ?? 0) === 0) onAdd(iso);
    else setPicked(iso);
  };

  return (
    <div>
      <div className="surface-card month-grid p-2.5 sm:p-4">
        {WEEKDAYS_SHORT.map((weekday) => (
          <div key={weekday} className="month-weekday">
            {weekday}
          </div>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <div key={`lead-${i}`} className="month-cell month-cell-blank" />
        ))}
        {days.map((iso) => {
          const events = eventsByDay.get(iso) ?? [];
          const isToday = iso === todayIso;
          return (
            <div
              key={iso}
              className={cn(
                "month-cell",
                weekdayIndex(iso) >= 5 && "month-cell-weekend",
                iso === selected && "month-cell-selected",
              )}
            >
              <button
                type="button"
                onClick={() => selectDay(iso)}
                aria-label={`${formatDayMonth(iso)}, ${pluralEvents(events.length)}`}
                aria-pressed={iso === selected}
                className="absolute inset-0 rounded-[inherit]"
              />
              <span
                className={cn(
                  "month-cell-number",
                  isToday && "month-cell-number-today",
                  iso < todayIso && "text-muted-foreground",
                )}
              >
                {dayNumber(iso)}
              </span>

              <span className="month-marks" aria-hidden>
                {events.slice(0, 4).map((event) => (
                  <span
                    key={event.id}
                    style={{ backgroundColor: getProject(event.project).color }}
                  />
                ))}
              </span>

              <span className="month-events">
                {events.slice(0, VISIBLE_EVENTS).map((event) => {
                  const time = formatTime(event.event_time);
                  const title = cleanText(event.title);
                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => onOpen(event)}
                      title={`${time ? `${time} · ` : ""}${title}`}
                      style={{ "--p": getProject(event.project).color } as CSSProperties}
                      className="month-event"
                    >
                      <ProjectLogo id={event.project} className="month-event-logo" />
                      <span className="line-clamp-2">{title}</span>
                    </button>
                  );
                })}
                {events.length > VISIBLE_EVENTS ? (
                  <span className="px-1.5 text-xs font-bold text-muted-foreground">
                    ще {events.length - VISIBLE_EVENTS}
                  </span>
                ) : null}
              </span>
            </div>
          );
        })}
        {Array.from({ length: trail }, (_, i) => (
          <div key={`trail-${i}`} className="month-cell month-cell-blank" />
        ))}
      </div>

      {selected ? (
        <div className="mt-4">
          <DayRow
            iso={selected}
            events={eventsByDay.get(selected) ?? []}
            isToday={selected === todayIso}
            canEdit={canEdit}
            onAdd={onAdd}
            onOpen={onOpen}
          />
        </div>
      ) : (
        <p className="mt-4 text-center text-sm text-muted-foreground md:hidden">
          Торкніться дня, щоб побачити події
        </p>
      )}
    </div>
  );
}
