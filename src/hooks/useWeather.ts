// The one hook the screen uses. It ties everything together:
//   1. shows the cached forecast immediately (if there is one),
//   2. finds the device location,
//   3. fetches a fresh forecast for it and updates the screen,
//   4. falls back gracefully when offline or when location is unavailable.

import { useCallback, useEffect, useRef, useState } from "react";
import { reverseGeocode } from "../api/geocoding";
import {
  getCachedWeather,
  getWeather,
  type WeatherSource,
} from "../services/weatherService";
import type { Coordinates, WeatherData } from "../types/weather";
import type { LocationError } from "../services/location";
import { useGeolocation } from "./useGeolocation";
import { useOnlineStatus } from "./useOnlineStatus";

export type WeatherStatus =
  | "loading" // nothing to show yet
  | "ready" // `data` is available (fresh or cached)
  | "error"; // nothing to show and nothing can be loaded

export interface UseWeatherResult {
  data: WeatherData | null;
  status: WeatherStatus;
  /** Where `data` came from. "cache" means it may be out of date. */
  source: WeatherSource | null;
  /** True while a fresh forecast is being fetched (data may already be shown). */
  isRefreshing: boolean;
  isOnline: boolean;
  /**
   * When status is "error": what went wrong.
   * When status is "ready" and source is "cache": why fresh data could not
   * be loaded. Otherwise null.
   */
  error: string | null;
  /** Set when the device location failed, even if cached data is shown. */
  locationError: LocationError | null;
  refresh: () => void;
}

// Re-fetch when the app comes back to the foreground after this long.
const STALE_AFTER_MS = 30 * 60_000;

const OFFLINE_NO_CACHE_MESSAGE =
  "You're offline and there is no saved forecast yet. Connect to the internet to load the weather.";

export function useWeather(): UseWeatherResult {
  const isOnline = useOnlineStatus();
  const geo = useGeolocation();

  const [data, setData] = useState<WeatherData | null>(null);
  const [source, setSource] = useState<WeatherSource | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const [cachedCoords, setCachedCoords] = useState<Coordinates | null>(null);
  const [cacheChecked, setCacheChecked] = useState(false);

  // 1. Show the saved forecast right away.
  useEffect(() => {
    let cancelled = false;
    void getCachedWeather().then((cached) => {
      if (cancelled) return;
      if (cached) {
        setCachedCoords({ latitude: cached.latitude, longitude: cached.longitude });
        // Never replace fresher data that arrived while the cache was loading.
        setData((prev) => prev ?? cached);
        setSource((prev) => prev ?? "cache");
      }
      setCacheChecked(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // 2. Which coordinates to fetch for:
  //    - the device location when we have it, otherwise
  //    - the last forecast's location, but only once location has failed
  //      (while it is still loading we wait, to avoid fetching twice).
  const fromGps = geo.coords !== null;
  const coords = geo.coords ?? (geo.status === "error" ? cachedCoords : null);
  const lat = coords?.latitude;
  const lon = coords?.longitude;

  // 3. Fetch a fresh forecast whenever the place changes, the connection
  //    returns, or refresh() is called.
  useEffect(() => {
    if (lat === undefined || lon === undefined || !isOnline) {
      setIsRefreshing(false);
      return;
    }

    const controller = new AbortController();
    setIsRefreshing(true);

    getWeather(
      { latitude: lat, longitude: lon },
      {
        signal: controller.signal,
        // Place-name lookup is only allowed for the device's own position,
        // not for the cached fallback coordinates.
        resolveName: fromGps ? reverseGeocode : undefined,
      },
    )
      .then((result) => {
        if (controller.signal.aborted) return; // a newer request replaced this one
        setData(result.data);
        setSource(result.source);
        setFetchError(result.error ?? null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setFetchError(
          err instanceof Error ? err.message : "Could not load the forecast.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsRefreshing(false);
      });

    return () => controller.abort();
  }, [lat, lon, fromGps, isOnline, refreshTick]);

  // 4. Refresh stale data when the app returns to the foreground.
  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    const onVisibilityChange = () => {
      const current = dataRef.current;
      if (
        document.visibilityState === "visible" &&
        current &&
        Date.now() - current.fetchedAt > STALE_AFTER_MS
      ) {
        setRefreshTick((t) => t + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  const geoRefresh = geo.refresh;
  const refresh = useCallback(() => {
    geoRefresh(); // re-read the device location
    setRefreshTick((t) => t + 1); // and re-fetch for the current place
  }, [geoRefresh]);

  // Derive what the screen should show.
  let error: string | null;
  if (data) {
    error = fetchError;
  } else if (cacheChecked && !isOnline) {
    error = OFFLINE_NO_CACHE_MESSAGE;
  } else if (cacheChecked && geo.status === "error" && geo.error) {
    error = geo.error.message;
  } else {
    error = fetchError;
  }

  const status: WeatherStatus = data ? "ready" : error ? "error" : "loading";

  return {
    data,
    status,
    source,
    isRefreshing,
    isOnline,
    error,
    locationError: geo.error,
    refresh,
  };
}
