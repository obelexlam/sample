import type { WeatherData } from "../types/weather";
import { formatLongDate, formatTemp } from "../utils/format";
import { getWeatherInfo } from "../utils/weatherCodes";

interface Props {
  data: WeatherData;
}

/** Hero section: place, big temperature, condition, today's high and low. */
export default function CurrentWeather({ data }: Props) {
  const { current, daily } = data;
  const info = getWeatherInfo(current.weatherCode, current.isDay);
  const today = daily[0];

  return (
    <section className="current" aria-label="Current weather">
      <h1 className="current__place">{data.locationName ?? "Current location"}</h1>
      <p className="current__date">{formatLongDate(current.time)}</p>

      <div className="current__temp" aria-label={`${Math.round(current.temperature)} degrees`}>
        {formatTemp(current.temperature)}
      </div>

      <p className="current__condition">
        <span aria-hidden="true">{info.icon}</span> {info.label}
      </p>

      {today && (
        <p className="current__range">
          <span>H: {formatTemp(today.tempMax)}</span>
          <span>L: {formatTemp(today.tempMin)}</span>
        </p>
      )}
    </section>
  );
}
