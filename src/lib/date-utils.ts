export const MONTHS = [
  "Січень",
  "Лютий",
  "Березень",
  "Квітень",
  "Травень",
  "Червень",
  "Липень",
  "Серпень",
  "Вересень",
  "Жовтень",
  "Листопад",
  "Грудень",
];

export const MONTHS_GEN = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

export const WEEKDAYS_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
export const WEEKDAYS_FULL = [
  "Неділя",
  "Понеділок",
  "Вівторок",
  "Середа",
  "Четвер",
  "П’ятниця",
  "Субота",
];

export function toISO(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function daysInMonth(year: number, month: number): string[] {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => toISO(new Date(year, month, i + 1)));
}

/** Monday-first index 0..6 */
export function weekdayIndex(iso: string): number {
  const d = new Date(`${iso}T00:00:00`);
  return (d.getDay() + 6) % 7;
}

export function dayNumber(iso: string): number {
  return Number(iso.slice(8, 10));
}

export function formatLongDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(t: string | null): string | null {
  if (!t) return null;
  return t.slice(0, 5);
}

export function monthLabel(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

/** "6 грудня" */
export function formatDayMonth(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}

export function weekdayFull(iso: string): string {
  return WEEKDAYS_FULL[new Date(`${iso}T00:00:00`).getDay()] ?? "";
}

/** "1 подія", "3 події", "5 подій" */
export function pluralEvents(count: number): string {
  if (count === 0) return "Немає подій";
  const tens = count % 100;
  const ones = count % 10;
  if (ones === 1 && tens !== 11) return `${count} подія`;
  if (ones >= 2 && ones <= 4 && (tens < 12 || tens > 14)) return `${count} події`;
  return `${count} подій`;
}

const ENTITIES: Record<string, string> = {
  "&laquo;": "«",
  "&raquo;": "»",
  "&quot;": '"',
  "&#39;": "'",
  "&nbsp;": " ",
  "&ndash;": "–",
  "&mdash;": "—",
  "&amp;": "&",
};

/** Imported events sometimes carry raw HTML entities, e.g. "&laquo;". */
export function cleanText(text: string): string {
  return text.replace(/&(?:laquo|raquo|quot|#39|nbsp|ndash|mdash|amp);/g, (m) => ENTITIES[m] ?? m);
}

export function safeHttpUrl(value: string | null): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null;
}
