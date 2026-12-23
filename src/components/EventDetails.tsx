import * as Dialog from "@radix-ui/react-dialog";
import { CalendarDays, Clock, ExternalLink, LockKeyhole, MapPin, X } from "lucide-react";
import type { CSSProperties } from "react";
import type { EventRow } from "@/lib/events";
import { getProject, projectLogo } from "@/lib/projects";
import { cleanText, formatLongDate, formatTime, safeHttpUrl, weekdayFull } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

type Props = {
  event: EventRow | null;
  onClose: () => void;
  onEdit: (event: EventRow) => void;
};

/** Read-only event card, so viewers can see details without the editor password. */
export function EventDetails({ event, onClose, onEdit }: Props) {
  const project = event ? getProject(event.project) : null;
  const link = safeHttpUrl(event?.link ?? null);
  const logo = project ? projectLogo(project.id) : null;

  return (
    <Dialog.Root open={event !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="event-editor-shell fixed inset-0 z-50 bg-scrim" />
        {event && project ? (
          <Dialog.Content
            aria-describedby={undefined}
            style={{ "--p": project.color } as CSSProperties}
            className="details-panel fixed z-50 flex flex-col overflow-hidden bg-card shadow-float outline-none"
          >
            <div className="details-hero shrink-0 px-5 pb-5 pt-4 sm:px-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {logo ? (
                    <img
                      src={logo}
                      alt=""
                      className={cn("details-logo", project.id === "echo" && "details-logo-full")}
                    />
                  ) : null}
                  <span className="project-ink text-sm font-bold">{project.name}</span>
                </div>
                <Dialog.Close
                  aria-label="Закрити"
                  className="-mr-2 grid size-10 place-items-center rounded-full hover:bg-foreground/10"
                >
                  <X className="size-5" />
                </Dialog.Close>
              </div>
              <Dialog.Title className="mt-3 text-balance text-2xl font-extrabold leading-tight [overflow-wrap:anywhere]">
                {cleanText(event.title)}
              </Dialog.Title>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5 sm:px-6">
              <p className="flex items-start gap-3 font-semibold">
                <CalendarDays className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                {weekdayFull(event.event_date)}, {formatLongDate(event.event_date)}
              </p>
              <p className="flex items-start gap-3 font-semibold">
                <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                {formatTime(event.event_time) ?? "Без часу"}
              </p>
              {event.location ? (
                <p className="flex items-start gap-3 font-semibold">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
                  <span className="[overflow-wrap:anywhere]">{cleanText(event.location)}</span>
                </p>
              ) : null}
              {event.description ? (
                <p className="whitespace-pre-line border-t border-border pt-4 leading-relaxed [overflow-wrap:anywhere]">
                  {cleanText(event.description)}
                </p>
              ) : null}
            </div>

            <div className="details-actions flex shrink-0 gap-2 border-t border-border px-5 pt-4 sm:px-6">
              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex h-12 flex-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-3 font-bold text-primary-foreground"
                >
                  <ExternalLink className="size-4" /> Відкрити посилання
                </a>
              ) : null}
              <button
                type="button"
                onClick={() => onEdit(event)}
                className="flex h-12 flex-auto items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border px-3 font-bold hover:bg-elevated"
              >
                <LockKeyhole className="size-4" /> Редагувати
              </button>
            </div>
          </Dialog.Content>
        ) : null}
      </Dialog.Portal>
    </Dialog.Root>
  );
}
