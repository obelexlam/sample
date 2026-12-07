import type { WeatherSource } from "../services/weatherService";
import { formatLastUpdated } from "../utils/format";

interface Props {
  isOnline: boolean;
  source: WeatherSource | null;
  fetchedAt: number;
  /** Why fresh data could not be loaded (from useWeather). */
  error: string | null;
  /** True when the device location failed and the last place is used. */
  usingSavedLocation: boolean;
}

/**
 * Shown above the forecast when the data on screen is not fresh:
 * the device is offline, a refresh failed, or the location is the saved one.
 * Renders nothing when everything is up to date.
 */
export default function OfflineBanner({
  isOnline,
  source,
  fetchedAt,
  error,
  usingSavedLocation,
}: Props) {
  const showingSaved = source === "cache";
  if (isOnline && !showingSaved && !usingSavedLocation) return null;

  const updated = formatLastUpdated(fetchedAt);
  let headline: string;
  if (!isOnline) {
    headline = "You're offline. Showing your last saved forecast.";
  } else if (showingSaved) {
    headline = error
      ? `Couldn't refresh. Showing your last saved forecast.`
      : "Showing your last saved forecast.";
  } else {
    headline = "Location unavailable. Using your last known location.";
  }

  return (
    <div className="banner" role="status">
      <strong className="banner__headline">{headline}</strong>
      <span className="banner__detail">
        {showingSaved || !isOnline ? updated : null}
        {showingSaved && error && isOnline ? ` · ${error}` : null}
      </span>
    </div>
  );
}
