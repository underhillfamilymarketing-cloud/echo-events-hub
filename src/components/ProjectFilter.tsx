import type { CSSProperties } from "react";
import { PROJECTS } from "@/lib/projects";
import { cn } from "@/lib/utils";
import { ProjectLogo } from "./ProjectLogo";

type Props = {
  selected: string[];
  onToggle: (id: string) => void;
  onReset: () => void;
  vertical?: boolean;
  /** Events per project in the open month. */
  counts?: Map<string, number>;
};

export function ProjectFilter({ selected, onToggle, onReset, vertical, counts }: Props) {
  const all = selected.length === 0;
  const total = [...(counts?.values() ?? [])].reduce((sum, count) => sum + count, 0);

  return (
    <div
      className={cn(
        vertical
          ? "flex flex-col gap-1.5"
          : "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1",
      )}
    >
      <button
        type="button"
        aria-pressed={all}
        data-project-id="all"
        onClick={onReset}
        className={cn("project-chip project-chip-all", vertical && "project-chip-row")}
      >
        <span className="flex-1 text-left">Усі проєкти</span>
        {vertical && total > 0 ? <span className="tabular-nums">{total}</span> : null}
      </button>
      {PROJECTS.map((project) => {
        const count = counts?.get(project.id) ?? 0;
        return (
          <button
            key={project.id}
            type="button"
            aria-pressed={selected.includes(project.id)}
            data-project-id={project.id}
            onClick={() => onToggle(project.id)}
            style={{ "--p": project.color } as CSSProperties}
            className={cn("project-chip", vertical && "project-chip-row")}
          >
            <ProjectLogo id={project.id} />
            <span className="min-w-0 flex-1 truncate text-left">{project.name}</span>
            {vertical && count > 0 ? <span className="tabular-nums">{count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
