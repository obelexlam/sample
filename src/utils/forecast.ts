// Small selectors that pick the right slice of a forecast for the screen.

import type { DailyForecast, HourlyForecast } from "../types/weather";

/**
 * The next `count` hours, starting with the current hour.
 * `currentTime` is the local ISO time of the current reading, e.g.
 * "2026-12-06T19:15". ISO strings in the same time zone sort correctly as
 * plain text, so no date parsing is needed.
 */
export function upcomingHours(
  hourly: HourlyForecast[],
  currentTime: string,
  count: number = 24,
): HourlyForecast[] {
  const thisHour = `${currentTime.slice(0, 13)}:00`; // "2026-12-06T19:00"
  const start = hourly.findIndex((h) => h.time >= thisHour);
  return start === -1 ? [] : hourly.slice(start, start + count);
}

/** Lowest and highest temperature across the whole daily forecast. */
export function weekRange(daily: DailyForecast[]): { min: number; max: number } {
  if (daily.length === 0) return { min: 0, max: 0 };
  return {
    min: Math.min(...daily.map((d) => d.tempMin)),
    max: Math.max(...daily.map((d) => d.tempMax)),
  };
}

/**
 * Position of one day's temperature bar inside the week's range, as
 * percentages: { left: 20, width: 50 } draws a bar from 20% to 70% of the track.
 */
export function rangeBar(
  day: DailyForecast,
  week: { min: number; max: number },
): { left: number; width: number } {
  const span = week.max - week.min || 1; // avoid dividing by zero
  const left = ((day.tempMin - week.min) / span) * 100;
  const width = ((day.tempMax - day.tempMin) / span) * 100;
  return { left, width: Math.max(width, 4) }; // keep very small ranges visible
}
