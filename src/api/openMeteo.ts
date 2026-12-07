import type {
  Coordinates,
  DailyForecast,
  HourlyForecast,
  OpenMeteoResponse,
  WeatherData,
} from "../types/weather";

const BASE_URL = "https://api.open-meteo.com/v1/forecast";
const REQUEST_TIMEOUT_MS = 10_000;

// Variables requested from the API. Anything added here must also be added
// to OpenMeteoResponse in types/weather.ts and handled in mapResponse below.
const CURRENT_VARS = [
  "temperature_2m",
  "relative_humidity_2m",
  "apparent_temperature",
  "is_day",
  "weather_code",
  "wind_speed_10m",
];

const HOURLY_VARS = [
  "temperature_2m",
  "weather_code",
  "precipitation_probability",
  "is_day",
];

const DAILY_VARS = [
  "weather_code",
  "temperature_2m_max",
  "temperature_2m_min",
  "sunrise",
  "sunset",
  "precipitation_probability_max",
];

export class WeatherApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "WeatherApiError";
    this.status = status;
  }
}

/** Builds the forecast URL for one location. */
export function buildForecastUrl({ latitude, longitude }: Coordinates): string {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current: CURRENT_VARS.join(","),
    hourly: HOURLY_VARS.join(","),
    daily: DAILY_VARS.join(","),
    timezone: "auto", // times come back in the location's own time zone
    forecast_days: "7",
    temperature_unit: "celsius",
    wind_speed_unit: "kmh",
  });
  return `${BASE_URL}?${params.toString()}`;
}

/**
 * Fetches the forecast JSON for a location and returns it as app model data.
 * Throws WeatherApiError on network failure, timeout, bad status or a
 * response that is missing the expected fields. The caller (weatherService)
 * decides whether to fall back to the offline cache.
 */
export async function fetchForecast(
  coords: Coordinates,
  signal?: AbortSignal,
): Promise<WeatherData> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetch(buildForecastUrl(coords), { signal: combined });
  } catch (err) {
    if (signal?.aborted) throw err; // caller cancelled on purpose
    if (timeout.aborted) {
      throw new WeatherApiError("The weather service took too long to respond.");
    }
    throw new WeatherApiError("Could not reach the weather service.");
  }

  if (!response.ok) {
    throw new WeatherApiError(
      `Weather service returned an error (${response.status}).`,
      response.status,
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new WeatherApiError("The weather service sent an unreadable response.");
  }

  if (!isForecastResponse(json)) {
    throw new WeatherApiError("The weather service response was incomplete.");
  }

  return mapResponse(json);
}

// ---------------------------------------------------------------------------
// Validation and mapping
// ---------------------------------------------------------------------------

/** Minimal shape check so a malformed response can't crash the UI later. */
function isForecastResponse(value: unknown): value is OpenMeteoResponse {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<OpenMeteoResponse>;
  return (
    typeof v.latitude === "number" &&
    typeof v.longitude === "number" &&
    typeof v.timezone === "string" &&
    typeof v.current === "object" &&
    v.current !== null &&
    typeof v.current.temperature_2m === "number" &&
    typeof v.hourly === "object" &&
    v.hourly !== null &&
    Array.isArray(v.hourly.time) &&
    typeof v.daily === "object" &&
    v.daily !== null &&
    Array.isArray(v.daily.time)
  );
}

/** Converts the raw API JSON (parallel arrays) into app model objects. */
export function mapResponse(
  raw: OpenMeteoResponse,
  fetchedAt: number = Date.now(),
): WeatherData {
  const { current, hourly, daily } = raw;

  const hourlyForecast: HourlyForecast[] = hourly.time.map((time, i) => ({
    time,
    temperature: hourly.temperature_2m[i],
    weatherCode: hourly.weather_code[i],
    precipitationChance: hourly.precipitation_probability[i] ?? 0,
    isDay: hourly.is_day[i] === 1,
  }));

  const dailyForecast: DailyForecast[] = daily.time.map((date, i) => ({
    date,
    weatherCode: daily.weather_code[i],
    tempMax: daily.temperature_2m_max[i],
    tempMin: daily.temperature_2m_min[i],
    sunrise: daily.sunrise[i],
    sunset: daily.sunset[i],
    precipitationChance: daily.precipitation_probability_max[i] ?? 0,
  }));

  return {
    latitude: raw.latitude,
    longitude: raw.longitude,
    timezone: raw.timezone,
    locationName: null,
    fetchedAt,
    current: {
      time: current.time,
      temperature: current.temperature_2m,
      feelsLike: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      weatherCode: current.weather_code,
      isDay: current.is_day === 1,
    },
    hourly: hourlyForecast,
    daily: dailyForecast,
  };
}
