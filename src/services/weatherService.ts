// The single entry point the UI uses to get weather data.
//
// Strategy: network first, cache as fallback.
//   1. Try to fetch a fresh forecast from Open-Meteo.
//   2. On success, save it to the offline cache and return it.
//   3. On failure (offline, timeout, server error), return the last cached
//      forecast instead, flagged with source "cache" so the UI can show an
//      "offline / last updated" notice.
//   4. If there is no cache either, throw so the UI can show an error.

import { fetchForecast, WeatherApiError } from "../api/openMeteo";
import type { Coordinates, WeatherData } from "../types/weather";
import { loadWeather, saveWeather } from "./cache";

export type WeatherSource = "network" | "cache";

export interface WeatherResult {
  data: WeatherData;
  source: WeatherSource;
  /** Why fresh data could not be loaded. Only set when source is "cache". */
  error?: string;
}

/**
 * Looks up a place name for coordinates (e.g. "Guwahati").
 * Implemented later in api/geocoding.ts. Return null when unknown.
 */
export type NameResolver = (
  coords: Coordinates,
  signal?: AbortSignal,
) => Promise<string | null>;

export interface GetWeatherOptions {
  signal?: AbortSignal;
  resolveName?: NameResolver;
}

// Two points closer than this (in degrees, roughly 5 km) count as the same
// place, so a cached place name can be reused when name lookup fails offline.
const SAME_PLACE_DEGREES = 0.05;

function isSamePlace(a: Coordinates, b: Coordinates): boolean {
  return (
    Math.abs(a.latitude - b.latitude) < SAME_PLACE_DEGREES &&
    Math.abs(a.longitude - b.longitude) < SAME_PLACE_DEGREES
  );
}

/** Never rejects: a failed name lookup just means "no name". */
async function safeResolveName(
  coords: Coordinates,
  resolveName: NameResolver | undefined,
  signal: AbortSignal | undefined,
): Promise<string | null> {
  if (!resolveName) return null;
  try {
    return await resolveName(coords, signal);
  } catch {
    return null;
  }
}

function errorMessage(err: unknown): string {
  return err instanceof WeatherApiError
    ? err.message
    : "Something went wrong while loading the forecast.";
}

/** Returns the last saved forecast, for showing something instantly on launch. */
export async function getCachedWeather(): Promise<WeatherData | null> {
  return loadWeather();
}

/** Gets the forecast for a location: fresh if possible, otherwise cached. */
export async function getWeather(
  coords: Coordinates,
  { signal, resolveName }: GetWeatherOptions = {},
): Promise<WeatherResult> {
  try {
    // Forecast and place name are independent, so run them together.
    const [forecast, name] = await Promise.all([
      fetchForecast(coords, signal),
      safeResolveName(coords, resolveName, signal),
    ]);

    let locationName = name;
    if (locationName === null) {
      // Name lookup failed or was not provided: reuse the cached name if the
      // cached forecast is for (nearly) the same place.
      const cached = await loadWeather();
      if (cached && isSamePlace(cached, forecast)) {
        locationName = cached.locationName;
      }
    }

    const data: WeatherData = { ...forecast, locationName };
    await saveWeather(data);
    return { data, source: "network" };
  } catch (err) {
    // The caller cancelled on purpose (e.g. the screen was closed): not a failure.
    if (signal?.aborted) throw err;

    const cached = await loadWeather();
    if (cached) {
      return { data: cached, source: "cache", error: errorMessage(err) };
    }
    throw err instanceof WeatherApiError
      ? err
      : new WeatherApiError(errorMessage(err));
  }
}
