import type { WeatherData } from "../types/weather";
import {
  formatClock,
  formatPercent,
  formatTempWithUnit,
  formatWind,
} from "../utils/format";

interface Props {
  data: WeatherData;
}

interface Tile {
  label: string;
  value: string;
  icon: string;
}

/** Humidity, wind, sunrise, sunset and a couple of related readings. */
export default function DetailsGrid({ data }: Props) {
  const { current, daily } = data;
  const today = daily[0];

  const tiles: Tile[] = [
    { label: "Humidity", value: formatPercent(current.humidity), icon: "💧" },
    { label: "Wind", value: formatWind(current.windSpeed), icon: "💨" },
    { label: "Feels like", value: formatTempWithUnit(current.feelsLike), icon: "🌡️" },
  ];

  if (today) {
    tiles.push(
      { label: "Rain chance", value: formatPercent(today.precipitationChance), icon: "🌧️" },
      { label: "Sunrise", value: formatClock(today.sunrise), icon: "🌅" },
      { label: "Sunset", value: formatClock(today.sunset), icon: "🌇" },
    );
  }

  return (
    <section aria-label="Weather details">
      <h2 className="sr-only">Details</h2>
      <dl className="details">
        {tiles.map((tile) => (
          <div className="details__tile" key={tile.label}>
            <dt className="details__label">
              <span aria-hidden="true">{tile.icon}</span> {tile.label}
            </dt>
            <dd className="details__value">{tile.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
