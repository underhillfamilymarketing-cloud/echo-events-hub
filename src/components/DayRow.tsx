import { Plus } from "lucide-react";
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
  canEdit?: boolean;
  onAdd: (iso: string) => void;
  onOpen: (event: EventRow) => void;
};

export function DayRow({ iso, events, isToday, canEdit = false, onAdd, onOpen }: Props) {
  const weekday = weekdayIndex(iso);

  return (
    <section
      id={`day-${iso}`}
      className={cn("day-card", isToday && "day-card-today")}
      aria-label={formatDayMonth(iso)}
    >
      <header className="flex items-center gap-3">
        <span className={cn("day-number", isToday && "day-number-today")}>{dayNumber(iso)}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("font-bold", weekday >= 5 && !isToday && "text-muted-foreground")}>
            {WEEKDAYS_SHORT[weekday]}
            {isToday ? <span className="ml-2 font-extrabold text-today">Сьогодні</span> : null}
          </p>
          <p className="text-sm text-muted-foreground">{pluralEvents(events.length)}</p>
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => onAdd(iso)}
            aria-label="Додати подію"
            title="Додати подію"
            className="day-add-button"
          >
            <Plus className="size-5" />
          </button>
        ) : null}
      </header>

      {events.length > 0 ? (
        <div className="mt-3 flex flex-col gap-2">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onClick={() => onOpen(event)} />
          ))}
        </div>
      ) : null}
    </section>
  );
}
