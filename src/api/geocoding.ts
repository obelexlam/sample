// Reverse geocoding: turns coordinates into a place name such as "Guwahati".
//
// Open-Meteo has no reverse-geocoding endpoint, so this uses BigDataCloud's
// free client-side API (no key needed):
//   https://www.bigdatacloud.com/docs/api/free-reverse-geocode-to-city-api
//
// Its terms: call it from the browser/app, and only with the DEVICE's own
// current location (not stored or third-party coordinates). That fits this
// app, which looks up a name only for the GPS position. If we later add a
// place search, take the name from the search result instead of calling this.

import type { Coordinates } from "../types/weather";

const BASE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";
const REQUEST_TIMEOUT_MS = 5_000;

interface ReverseGeocodeResponse {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
}

function clean(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value.trim() : null;
}

/**
 * Returns a display name for the coordinates, or null if it can't be found.
 * Never throws: a missing place name must not block showing the weather.
 * Matches the NameResolver type in services/weatherService.ts.
 */
export async function reverseGeocode(
  { latitude, longitude }: Coordinates,
  signal?: AbortSignal,
): Promise<string | null> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    localityLanguage: "en",
  });

  try {
    const response = await fetch(`${BASE_URL}?${params.toString()}`, {
      signal: combined,
    });
    if (!response.ok) return null;

    const json: unknown = await response.json();
    if (typeof json !== "object" || json === null) return null;
    const place = json as ReverseGeocodeResponse;

    // "city" is the most significant populated place; fall back to the
    // smaller "locality", then the state, then the country.
    return (
      clean(place.city) ??
      clean(place.locality) ??
      clean(place.principalSubdivision) ??
      clean(place.countryName)
    );
  } catch {
    return null;
  }
}
