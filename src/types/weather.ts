// ---------------------------------------------------------------------------
// 1. Raw JSON returned by the Open-Meteo forecast API (DTO = data transfer
//    object). Field names match the API exactly. Arrays are parallel: the
//    value at index i of every array in `hourly` belongs to `hourly.time[i]`.
//    With `timezone=auto`, times are local to the forecast location and have
//    no UTC offset, e.g. "2026-12-06T19:00" (hourly) or "2026-12-06" (daily).
// ---------------------------------------------------------------------------

export interface OpenMeteoResponse {
  latitude: number;
  longitude: number;
  generationtime_ms: number;
  utc_offset_seconds: number;
  timezone: string;
  timezone_abbreviation: string;
  elevation: number;
  current_units: Record<string, string>;
  current: {
    time: string;
    interval: number;
    temperature_2m: number;
    relative_humidity_2m: number;
    apparent_temperature: number;
    is_day: number; // 1 = day, 0 = night
    weather_code: number;
    wind_speed_10m: number;
  };
  hourly_units: Record<string, string>;
  hourly: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability: number[];
    is_day: number[];
  };
  daily_units: Record<string, string>;
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise: string[];
    sunset: string[];
    precipitation_probability_max: number[];
  };
}

// ---------------------------------------------------------------------------
// 2. App model: what the UI, the cache and the hooks work with.
//    Units are fixed at the API boundary: °C, km/h, %.
//    Times stay as the API's local ISO strings; utils/format.ts turns them
//    into "7 PM", "Mon", "6:12 AM" etc.
// ---------------------------------------------------------------------------

export interface CurrentWeather {
  time: string; // local ISO time of the reading
  temperature: number; // °C
  feelsLike: number; // °C
  humidity: number; // %
  windSpeed: number; // km/h
  weatherCode: number; // WMO code, see utils/weatherCodes.ts
  isDay: boolean;
}

export interface HourlyForecast {
  time: string; // local ISO time, e.g. "2026-12-06T19:00"
  temperature: number; // °C
  weatherCode: number;
  precipitationChance: number; // %
  isDay: boolean;
}

export interface DailyForecast {
  date: string; // "2026-12-06"
  weatherCode: number;
  tempMax: number; // °C
  tempMin: number; // °C
  sunrise: string; // local ISO time
  sunset: string; // local ISO time
  precipitationChance: number; // % (maximum for the day)
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  timezone: string; // IANA name, e.g. "Asia/Kolkata"
  locationName: string | null; // filled in later by the geocoding step
  fetchedAt: number; // Date.now() when the data was fetched; drives "last updated"
  current: CurrentWeather;
  hourly: HourlyForecast[]; // 7 days of hours, starting at 00:00 today
  daily: DailyForecast[]; // 7 days, starting today
}

export interface Coordinates {
  latitude: number;
  longitude: number;
}
