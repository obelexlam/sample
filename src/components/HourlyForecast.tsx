import type { WeatherData } from "../types/weather";
import { formatHour, formatPercent, formatTemp } from "../utils/format";
import { upcomingHours } from "../utils/forecast";
import { getWeatherInfo } from "../utils/weatherCodes";

interface Props {
  data: WeatherData;
}

// Only show a rain chance when it is worth noticing.
const SHOW_RAIN_FROM_PERCENT = 20;

/** Horizontally scrolling strip with the next 24 hours. */
export default function HourlyForecast({ data }: Props) {
  const hours = upcomingHours(data.hourly, data.current.time, 24);
  if (hours.length === 0) return null;

  return (
    <section className="card" aria-label="Hourly forecast">
      <h2 className="card__title">Hourly forecast</h2>
      <ul className="hourly">
        {hours.map((hour, index) => {
          const info = getWeatherInfo(hour.weatherCode, hour.isDay);
          return (
            <li className="hourly__item" key={hour.time}>
              <span className="hourly__time">
                {index === 0 ? "Now" : formatHour(hour.time)}
              </span>
              <span className="hourly__icon" aria-label={info.label} role="img">
                {info.icon}
              </span>
              <span className="hourly__rain">
                {hour.precipitationChance >= SHOW_RAIN_FROM_PERCENT
                  ? formatPercent(hour.precipitationChance)
                  : " "}
              </span>
              <span className="hourly__temp">{formatTemp(hour.temperature)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
