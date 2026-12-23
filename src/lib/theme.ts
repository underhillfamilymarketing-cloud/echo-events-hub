export type Theme = "light" | "dark";

const STORAGE_KEY = "echo-theme";
const SURFACE: Record<Theme, string> = { light: "#f3f2f9", dark: "#0c0d12" };

/** The calendar is dark unless this device has chosen the light theme. */
export function storedTheme(): Theme {
  if (typeof window === "undefined") return "dark";
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

/** Runs in <head> before the first paint, so the light theme never flashes dark. */
export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem("${STORAGE_KEY}")==="light")document.documentElement.classList.remove("dark")}catch(e){}`;

export function currentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

/** Matches the browser and Telegram bars to the page background. */
export function syncSurfaceColor() {
  const color = SURFACE[currentTheme()];
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", color);
  const webApp = window.Telegram?.WebApp;
  try {
    webApp?.setHeaderColor?.(color);
    webApp?.setBackgroundColor?.(color);
    webApp?.setBottomBarColor?.(color);
  } catch {
    // Older Telegram clients do not support custom bar colors.
  }
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode: the choice simply lasts until the page is closed.
  }
  syncSurfaceColor();
}
