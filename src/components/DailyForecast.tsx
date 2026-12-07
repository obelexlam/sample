import type { WeatherData } from "../types/weather";
import { formatDayLabel, formatPercent, formatTemp } from "../utils/format";
import { rangeBar, weekRange } from "../utils/forecast";
import { getWeatherInfo } from "../utils/weatherCodes";

interface Props {
  data: WeatherData;
}

const SHOW_RAIN_FROM_PERCENT = 20;

/** Seven-day list: day, condition, rain chance, and a low-to-high bar. */
export default function DailyForecast({ data }: Props) {
  const { daily } = data;
  if (daily.length === 0) return null;

  const week = weekRange(daily);
  const todayIso = data.current.time;

  return (
    <section className="card" aria-label="7-day forecast">
      <h2 className="card__title">{daily.length}-day forecast</h2>
      <ul className="daily">
        {daily.map((day) => {
          const info = getWeatherInfo(day.weatherCode, true);
          const bar = rangeBar(day, week);
          return (
            <li className="daily__row" key={day.date}>
              <span className="daily__day">{formatDayLabel(day.date, todayIso)}</span>
              <span className="daily__icon" role="img" aria-label={info.label}>
                {info.icon}
              </span>
              <span className="daily__rain">
                {day.precipitationChance >= SHOW_RAIN_FROM_PERCENT
                  ? formatPercent(day.precipitationChance)
                  : ""}
              </span>
              <span className="daily__low">{formatTemp(day.tempMin)}</span>
              <span className="daily__track" aria-hidden="true">
                <span
                  className="daily__bar"
                  style={{ left: `${bar.left}%`, width: `${bar.width}%` }}
                />
              </span>
              <span className="daily__high">{formatTemp(day.tempMax)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
