import { useCallback, useEffect, useRef, useState } from "react";
import type { Coordinates } from "../types/weather";
import { getCurrentLocation, LocationError } from "../services/location";

export type GeolocationStatus = "loading" | "success" | "error";

export interface GeolocationState {
  status: GeolocationStatus;
  /** Last known position. Kept while refreshing and after a later failure. */
  coords: Coordinates | null;
  error: LocationError | null;
}

export interface UseGeolocationResult extends GeolocationState {
  /** Asks for the position again (e.g. pull to refresh, or after the user
   *  changes the permission in browser settings). */
  refresh: () => void;
}

function toLocationError(err: unknown): LocationError {
  return err instanceof LocationError
    ? err
    : new LocationError("unavailable", "Your location could not be determined.");
}

/** Requests the device location once on mount, and again on refresh(). */
export function useGeolocation(): UseGeolocationResult {
  const [state, setState] = useState<GeolocationState>({
    status: "loading",
    coords: null,
    error: null,
  });

  // Incremented for every request. A result is applied only if it belongs to
  // the latest request, so a slow old answer can't overwrite a newer one.
  const latestRequest = useRef(0);

  const locate = useCallback(async () => {
    const id = ++latestRequest.current;
    try {
      const coords = await getCurrentLocation();
      if (id === latestRequest.current) {
        setState({ status: "success", coords, error: null });
      }
    } catch (err) {
      if (id === latestRequest.current) {
        setState((prev) => ({
          status: "error",
          coords: prev.coords,
          error: toLocationError(err),
        }));
      }
    }
  }, []);

  useEffect(() => {
    void locate();
    return () => {
      latestRequest.current++; // ignore any answer that arrives after unmount
    };
  }, [locate]);

  const refresh = useCallback(() => {
    setState((prev) => ({ status: "loading", coords: prev.coords, error: null }));
    void locate();
  }, [locate]);

  return { ...state, refresh };
}
