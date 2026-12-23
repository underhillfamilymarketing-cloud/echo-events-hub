import { projectLogo } from "@/lib/projects";
import { cn } from "@/lib/utils";

type Props = { id: string; className?: string };

/** The venue's logo on a white plate; "Інше" has none and keeps its color mark. */
export function ProjectLogo({ id, className }: Props) {
  const logo = projectLogo(id);
  return (
    <span
      aria-hidden
      className={cn(
        "project-logo",
        !logo && "project-logo-none",
        id === "echo" && "project-logo-full",
        className,
      )}
    >
      {logo ? <img src={logo} alt="" /> : <span className="project-dot" />}
    </span>
  );
}
