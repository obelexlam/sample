// Maps WMO weather interpretation codes (the `weather_code` values returned
// by Open-Meteo) to a label, an icon and a visual theme.
// Code list: https://open-meteo.com/en/docs (section "WMO Weather codes").

/** Drives the background gradient (see styles/theme.css, added later). */
export type WeatherTheme =
  | "clear-day"
  | "clear-night"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "storm";

export interface WeatherInfo {
  label: string;
  icon: string; // emoji, so no image files are needed and it works offline
  theme: WeatherTheme;
}

interface CodeEntry {
  label: string;
  day: string;
  night: string;
  theme: (isDay: boolean) => WeatherTheme;
}

const clear = (isDay: boolean): WeatherTheme =>
  isDay ? "clear-day" : "clear-night";
const cloudy = (): WeatherTheme => "cloudy";
const fog = (): WeatherTheme => "fog";
const rain = (): WeatherTheme => "rain";
const snow = (): WeatherTheme => "snow";
const storm = (): WeatherTheme => "storm";

const CODES: Record<number, CodeEntry> = {
  0: { label: "Clear sky", day: "☀️", night: "🌙", theme: clear },
  1: { label: "Mainly clear", day: "🌤️", night: "🌙", theme: clear },
  2: { label: "Partly cloudy", day: "⛅", night: "☁️", theme: cloudy },
  3: { label: "Overcast", day: "☁️", night: "☁️", theme: cloudy },

  45: { label: "Fog", day: "🌫️", night: "🌫️", theme: fog },
  48: { label: "Freezing fog", day: "🌫️", night: "🌫️", theme: fog },

  51: { label: "Light drizzle", day: "🌦️", night: "🌧️", theme: rain },
  53: { label: "Drizzle", day: "🌦️", night: "🌧️", theme: rain },
  55: { label: "Heavy drizzle", day: "🌧️", night: "🌧️", theme: rain },
  56: { label: "Freezing drizzle", day: "🌧️", night: "🌧️", theme: rain },
  57: { label: "Heavy freezing drizzle", day: "🌧️", night: "🌧️", theme: rain },

  61: { label: "Light rain", day: "🌦️", night: "🌧️", theme: rain },
  63: { label: "Rain", day: "🌧️", night: "🌧️", theme: rain },
  65: { label: "Heavy rain", day: "🌧️", night: "🌧️", theme: rain },
  66: { label: "Freezing rain", day: "🌧️", night: "🌧️", theme: rain },
  67: { label: "Heavy freezing rain", day: "🌧️", night: "🌧️", theme: rain },

  71: { label: "Light snow", day: "🌨️", night: "🌨️", theme: snow },
  73: { label: "Snow", day: "❄️", night: "❄️", theme: snow },
  75: { label: "Heavy snow", day: "❄️", night: "❄️", theme: snow },
  77: { label: "Snow grains", day: "❄️", night: "❄️", theme: snow },

  80: { label: "Light showers", day: "🌦️", night: "🌧️", theme: rain },
  81: { label: "Showers", day: "🌧️", night: "🌧️", theme: rain },
  82: { label: "Violent showers", day: "🌧️", night: "🌧️", theme: rain },

  85: { label: "Light snow showers", day: "🌨️", night: "🌨️", theme: snow },
  86: { label: "Heavy snow showers", day: "🌨️", night: "🌨️", theme: snow },

  95: { label: "Thunderstorm", day: "⛈️", night: "⛈️", theme: storm },
  96: { label: "Thunderstorm, hail", day: "⛈️", night: "⛈️", theme: storm },
  99: { label: "Severe thunderstorm", day: "⛈️", night: "⛈️", theme: storm },
};

const UNKNOWN: CodeEntry = {
  label: "Unknown",
  day: "🌡️",
  night: "🌡️",
  theme: cloudy,
};

/**
 * Looks up display info for a weather code.
 * `isDay` picks the sun or moon variant; daily forecasts have no day/night
 * flag, so callers pass `true` there.
 */
export function getWeatherInfo(code: number, isDay: boolean = true): WeatherInfo {
  const entry = CODES[code] ?? UNKNOWN;
  return {
    label: entry.label,
    icon: isDay ? entry.day : entry.night,
    theme: entry.theme(isDay),
  };
}
