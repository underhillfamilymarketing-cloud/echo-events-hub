import { Clock, Link2, MapPin } from "lucide-react";
import type { CSSProperties } from "react";
import type { EventRow } from "@/lib/events";
import { getProject } from "@/lib/projects";
import { cleanText, formatLongDate, formatTime } from "@/lib/date-utils";
import { cn } from "@/lib/utils";
import { ProjectLogo } from "./ProjectLogo";

type Props = {
  event: EventRow;
  onClick: () => void;
  /** Show the date, for lists that are not grouped by day. */
  showDate?: boolean;
};

export function EventCard({ event, onClick, showDate = false }: Props) {
  const project = getProject(event.project);
  const time = formatTime(event.event_time);

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ "--p": project.color } as CSSProperties}
      className={cn("event-card", showDate && "event-card-dated")}
    >
      <span className="event-card-stripe" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="event-card-title-row">
          {time && !showDate ? <span className="event-time-badge">{time}</span> : null}
          <span className="line-clamp-3 font-bold leading-snug [overflow-wrap:anywhere]">
            {cleanText(event.title)}
          </span>
        </span>
        {showDate ? (
          <span className="mt-1 block text-sm text-muted-foreground">
            {formatLongDate(event.event_date)}
            {time ? ` · ${time}` : ""}
          </span>
        ) : null}
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="project-ink font-bold">{project.name}</span>
          {time ? null : (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> Без часу
            </span>
          )}
          {event.location ? (
            <span className="inline-flex min-w-0 max-w-full items-center gap-1">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{cleanText(event.location)}</span>
            </span>
          ) : null}
          {event.link ? <Link2 className="size-3.5" aria-label="Є посилання" /> : null}
        </span>
      </span>
      <ProjectLogo id={project.id} className="event-card-logo" />
    </button>
  );
}
