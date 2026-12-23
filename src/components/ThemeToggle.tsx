import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { currentTheme, setTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const [theme, setLocalTheme] = useState<Theme>("light");
  useEffect(() => setLocalTheme(currentTheme()), []);

  const next: Theme = theme === "dark" ? "light" : "dark";
  const label = next === "dark" ? "Темна тема" : "Світла тема";

  return (
    <button
      type="button"
      onClick={() => {
        setTheme(next);
        setLocalTheme(next);
      }}
      aria-label={label}
      title={label}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl font-bold hover:bg-elevated",
        showLabel ? "h-12 w-full border border-border text-sm" : "size-10 shrink-0",
      )}
    >
      {next === "dark" ? <Moon className="size-5" /> : <Sun className="size-5" />}
      {showLabel ? label : null}
    </button>
  );
}
