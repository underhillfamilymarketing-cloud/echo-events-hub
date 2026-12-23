import { Link2, MapPin } from "lucide-react";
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
      <span className="event-card-when">
        {showDate ? <span>{formatLongDate(event.event_date)}</span> : null}
        <span className={showDate ? "font-semibold" : ""}>{time ?? "Без часу"}</span>
      </span>
      <span className="min-w-0">
        <span className="line-clamp-3 text-base font-bold leading-snug [overflow-wrap:anywhere]">
          {cleanText(event.title)}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <span className="project-ink font-bold">{project.name}</span>
          {event.location ? (
            <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-foreground/75">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{cleanText(event.location)}</span>
            </span>
          ) : null}
          {event.link ? (
            <Link2 className="size-3.5 text-foreground/75" aria-label="Є посилання" />
          ) : null}
        </span>
      </span>
      <ProjectLogo id={project.id} className="event-card-logo" />
    </button>
  );
}
