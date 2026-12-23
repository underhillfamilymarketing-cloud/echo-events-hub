import type { ReactNode } from "react";
import type { EventRow } from "@/lib/events";
import { WEEKDAYS_SHORT, dayNumber, formatDayMonth, weekdayIndex } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { DayRow } from "./DayRow";

type Props = {
  days: string[];
  eventsByDay: Map<string, EventRow[]>;
  todayIso: string;
  canEdit: boolean;
  onAdd: (iso: string) => void;
  onOpen: (event: EventRow) => void;
  /** Shown under today's events. */
  todayNote?: ReactNode;
};

type Block = { kind: "day"; iso: string } | { kind: "free"; days: string[] };

/** Days with events (and today) get a full row; free days in between share one compact row. */
function toBlocks(days: string[], eventsByDay: Map<string, EventRow[]>, todayIso: string) {
  const blocks: Block[] = [];
  for (const iso of days) {
    if (iso === todayIso || (eventsByDay.get(iso)?.length ?? 0) > 0) {
      blocks.push({ kind: "day", iso });
      continue;
    }
    const last = blocks[blocks.length - 1];
    if (last?.kind === "free") last.days.push(iso);
    else blocks.push({ kind: "free", days: [iso] });
  }
  return blocks;
}

export function DayList({ days, eventsByDay, todayIso, canEdit, onAdd, onOpen, todayNote }: Props) {
  return (
    <div className="day-list">
      {toBlocks(days, eventsByDay, todayIso).map((block) =>
        block.kind === "day" ? (
          <DayRow
            key={block.iso}
            iso={block.iso}
            events={eventsByDay.get(block.iso) ?? []}
            isToday={block.iso === todayIso}
            isPast={block.iso < todayIso}
            canEdit={canEdit}
            onAdd={onAdd}
            onOpen={onOpen}
          >
            {block.iso === todayIso ? todayNote : null}
          </DayRow>
        ) : (
          <section key={block.days[0]} className="day-row day-row-free" aria-label="Дні без подій">
            <p className="pt-3 text-xs font-semibold leading-tight text-muted-foreground">
              Немає подій
            </p>
            <div className="free-days">
              {block.days.map((iso) => {
                const weekday = weekdayIndex(iso);
                const content = (
                  <>
                    <span className="text-base font-bold tabular-nums">{dayNumber(iso)}</span>
                    <span className="text-[0.7rem] font-semibold">{WEEKDAYS_SHORT[weekday]}</span>
                  </>
                );
                const className = cn("free-day", weekday >= 5 && "free-day-weekend");
                return canEdit ? (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => onAdd(iso)}
                    aria-label={`Додати подію: ${formatDayMonth(iso)}`}
                    title="Додати подію"
                    className={cn(className, "free-day-action")}
                  >
                    {content}
                  </button>
                ) : (
                  <span key={iso} className={className}>
                    {content}
                  </span>
                );
              })}
            </div>
          </section>
        ),
      )}
    </div>
  );
}
