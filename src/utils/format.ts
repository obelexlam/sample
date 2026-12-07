// Display formatting helpers. Everything here is pure (no side effects).
//
// Open-Meteo returns times in the forecast location's own time zone with no
// offset, e.g. "2026-12-06T19:00" or "2026-12-06". We read the digits as they
// are and never convert them, so the app shows the location's local time no
// matter what time zone the phone is in.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface LocalTime {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
}

function parseLocal(iso: string): LocalTime {
  const [date, time = "00:00"] = iso.split("T");
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return { year, month, day, hour: hour || 0, minute: minute || 0 };
}

function weekdayOf({ year, month, day }: LocalTime): string {
  // Date.UTC avoids any dependence on the device's time zone.
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

function to12Hour(hour: number): { hour12: number; suffix: "AM" | "PM" } {
  return { hour12: hour % 12 === 0 ? 12 : hour % 12, suffix: hour < 12 ? "AM" : "PM" };
}

// --- Numbers ---------------------------------------------------------------

/** 21.6 → "22°" (used for big temperature readouts and lists). */
export function formatTemp(celsius: number): string {
  return `${Math.round(celsius)}°`;
}

/** 21.6 → "22°C" */
export function formatTempWithUnit(celsius: number): string {
  return `${Math.round(celsius)}°C`;
}

/** 6.8 → "7 km/h" */
export function formatWind(kmh: number): string {
  return `${Math.round(kmh)} km/h`;
}

/** 64 → "64%" (also used for chance of rain) */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

// --- Times and dates -------------------------------------------------------

/** "2026-12-06T19:00" → "7 PM" (hourly forecast labels) */
export function formatHour(iso: string): string {
  const { hour12, suffix } = to12Hour(parseLocal(iso).hour);
  return `${hour12} ${suffix}`;
}

/** "2026-12-06T06:05" → "6:05 AM" (sunrise and sunset) */
export function formatClock(iso: string): string {
  const t = parseLocal(iso);
  const { hour12, suffix } = to12Hour(t.hour);
  return `${hour12}:${String(t.minute).padStart(2, "0")} ${suffix}`;
}

/**
 * "2026-12-07" → "Mon", or "Today" when it matches `todayIso`.
 * Pass the first entry of the daily forecast (or the current reading's date)
 * as `todayIso`; only the date part is compared.
 */
export function formatDayLabel(dateIso: string, todayIso: string): string {
  if (dateIso.slice(0, 10) === todayIso.slice(0, 10)) return "Today";
  return weekdayOf(parseLocal(dateIso));
}

/** "2026-12-06" → "Sunday, 6 Dec" (header under the location name) */
export function formatLongDate(iso: string): string {
  const t = parseLocal(iso);
  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const dayIndex = new Date(Date.UTC(t.year, t.month - 1, t.day)).getUTCDay();
  return `${FULL[dayIndex]}, ${t.day} ${MONTHS[t.month - 1]}`;
}

/**
 * Epoch ms → "Updated just now" / "Updated 5 min ago" / "Updated 3 h ago" /
 * "Updated 2 days ago". Used by the offline banner. `now` is injectable so
 * the function stays testable.
 */
export function formatLastUpdated(fetchedAt: number, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - fetchedAt) / 60_000));
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Updated ${hours} h ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days} ${days === 1 ? "day" : "days"} ago`;
}
