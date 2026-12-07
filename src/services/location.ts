// Gets the device's current position.
//   - In a browser: the standard Geolocation API.
//   - Inside the Android app: Capacitor's Geolocation plugin, which asks for
//     the Android location permission and reports clear errors.
// The rest of the app only calls getCurrentLocation() and does not care which.

import type { Coordinates } from "../types/weather";
import { isNativePlatform } from "../utils/platform";

export type LocationErrorCode =
  | "unsupported" // no location support on this device
  | "denied" // the user refused permission
  | "unavailable" // position could not be determined (GPS off, no signal)
  | "timeout"; // took too long

export class LocationError extends Error {
  readonly code: LocationErrorCode;

  constructor(code: LocationErrorCode, message: string) {
    super(message);
    this.name = "LocationError";
    this.code = code;
  }
}

export interface LocationOptions {
  /** Give up after this long. Default 10 seconds. */
  timeoutMs?: number;
  /** Accept a cached position up to this old. Default 10 minutes. */
  maxAgeMs?: number;
}

const MESSAGES: Record<LocationErrorCode, string> = {
  unsupported: "This device does not support location.",
  denied: "Location permission was denied. Allow location access to see your local weather.",
  unavailable: "Your location could not be determined. Check that location is turned on.",
  timeout: "Finding your location took too long. Please try again.",
};

const LOCATION_SERVICES_OFF_MESSAGE =
  "Location is turned off on this device. Turn it on in your device settings.";

function toLocationError(code: LocationErrorCode): LocationError {
  return new LocationError(code, MESSAGES[code]);
}

type ResolvedOptions = Required<LocationOptions>;

/**
 * Resolves with the device's coordinates, or rejects with a LocationError.
 * City-level accuracy is plenty for weather, so high accuracy (GPS chip) is
 * off: it is faster and saves battery.
 */
export function getCurrentLocation({
  timeoutMs = 10_000,
  maxAgeMs = 10 * 60_000,
}: LocationOptions = {}): Promise<Coordinates> {
  const options: ResolvedOptions = { timeoutMs, maxAgeMs };
  return isNativePlatform() ? getNativeLocation(options) : getBrowserLocation(options);
}

// ---------------------------------------------------------------------------
// Browser
// ---------------------------------------------------------------------------

function getBrowserLocation({ timeoutMs, maxAgeMs }: ResolvedOptions): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      reject(toLocationError("unsupported"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      (error) => {
        switch (error.code) {
          case error.PERMISSION_DENIED:
            reject(toLocationError("denied"));
            break;
          case error.TIMEOUT:
            reject(toLocationError("timeout"));
            break;
          default:
            reject(toLocationError("unavailable"));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: timeoutMs,
        maximumAge: maxAgeMs,
      },
    );
  });
}

// ---------------------------------------------------------------------------
// Android app (Capacitor)
// ---------------------------------------------------------------------------

// Error codes documented for @capacitor/geolocation.
const NATIVE_PERMISSION_DENIED = "OS-PLUG-GLOC-0003";
const NATIVE_SERVICES_DISABLED = "OS-PLUG-GLOC-0007";

function fromNativeError(err: unknown): LocationError {
  if (err instanceof LocationError) return err;

  const details = err as { code?: unknown; message?: unknown } | null;
  const code = String(details?.code ?? "");
  const message = String(details?.message ?? "").toLowerCase();

  if (code === NATIVE_PERMISSION_DENIED || (message.includes("permission") && message.includes("denied"))) {
    return toLocationError("denied");
  }
  if (code === NATIVE_SERVICES_DISABLED || message.includes("not enabled") || message.includes("services")) {
    return new LocationError("unavailable", LOCATION_SERVICES_OFF_MESSAGE);
  }
  if (message.includes("timeout") || message.includes("timed out")) {
    return toLocationError("timeout");
  }
  return toLocationError("unavailable");
}

async function getNativeLocation({ timeoutMs, maxAgeMs }: ResolvedOptions): Promise<Coordinates> {
  // Loaded only inside the app, so the plugin is not part of the browser path.
  let plugin: typeof import("@capacitor/geolocation");
  try {
    plugin = await import("@capacitor/geolocation");
  } catch {
    throw toLocationError("unsupported");
  }
  const { Geolocation } = plugin;

  try {
    // Ask for permission first. "Approximate" location is enough for weather,
    // so it is fine if the user grants only that.
    const current = await Geolocation.checkPermissions();
    const alreadyGranted =
      current.location === "granted" || current.coarseLocation === "granted";

    if (!alreadyGranted) {
      const requested = await Geolocation.requestPermissions({
        permissions: ["location", "coarseLocation"],
      });
      if (requested.location !== "granted" && requested.coarseLocation !== "granted") {
        throw toLocationError("denied");
      }
    }

    const position = await Geolocation.getCurrentPosition({
      enableHighAccuracy: false,
      timeout: timeoutMs,
      maximumAge: maxAgeMs,
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  } catch (err) {
    throw fromNativeError(err);
  }
}
