const asUtc = (value: string) => new Date(value.length === 10 ? `${value}T00:00Z` : `${value}Z`);

export const dateOf = (dateTime: string) => dateTime.slice(0, 10);
export const timeOf = (dateTime: string) => dateTime.slice(11, 16);

export function addDays(date: string, days: number) {
  const d = asUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Months are "YYYY-MM". */
export function addMonths(month: string, months: number) {
  const d = asUtc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 7);
}

export function addMinutes(dateTime: string, minutes: number) {
  return new Date(asUtc(dateTime).getTime() + minutes * 60_000).toISOString().slice(0, 16);
}

export const diffDays = (from: string, to: string) => (asUtc(to).getTime() - asUtc(from).getTime()) / 86_400_000;
export const diffMinutes = (from: string, to: string) => (asUtc(to).getTime() - asUtc(from).getTime()) / 60_000;

export function formatDuration(minutes: number) {
  const parts = [];
  if (minutes >= 60) parts.push(`${Math.floor(minutes / 60)} jam`);
  if (minutes % 60 > 0 || minutes === 0) parts.push(`${minutes % 60} menit`);
  return parts.join(" ");
}

export function minutesOfDay(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** Monday of the week that contains the date. */
export const startOfWeek = (date: string) => addDays(date, -((asUtc(date).getUTCDay() + 6) % 7));

/** Current wall-clock time in the spa's time zone, whatever the device or server uses. */
export function nowIn(timeZone: string, now = new Date()) {
  const text = new Intl.DateTimeFormat("sv-SE", { timeZone, dateStyle: "short", timeStyle: "short" }).format(now);
  return text.replace(" ", "T");
}

const DATE_STYLES = {
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  medium: { day: "numeric", month: "short", year: "numeric" },
  short: { weekday: "short", day: "numeric", month: "short" },
  weekday: { weekday: "short" },
  month: { month: "long", year: "numeric" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export function formatDate(date: string, style: keyof typeof DATE_STYLES = "medium") {
  return new Intl.DateTimeFormat("id-ID", { ...DATE_STYLES[style], timeZone: "UTC" }).format(asUtc(date));
}

/** The address can hold anything, and JavaScript quietly turns 31 February into 3 March. */
export const isDate = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value) &&
  new Date(`${value}T00:00Z`).toJSON()?.slice(0, 10) === value;
