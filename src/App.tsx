import { useEffect } from "react";
import CurrentWeather from "./components/CurrentWeather";
import DailyForecast from "./components/DailyForecast";
import DetailsGrid from "./components/DetailsGrid";
import ErrorState from "./components/ErrorState";
import HourlyForecast from "./components/HourlyForecast";
import LoadingState from "./components/LoadingState";
import OfflineBanner from "./components/OfflineBanner";
import { useWeather } from "./hooks/useWeather";
import { getWeatherInfo } from "./utils/weatherCodes";

export default function App() {
  const weather = useWeather();
  const { data, status } = weather;

  // The weather picks the background (see styles/theme.css).
  const theme = data
    ? getWeatherInfo(data.current.weatherCode, data.current.isDay).theme
    : "clear-day";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <main className="app">
      {status === "loading" && <LoadingState />}

      {status === "error" && (
        <ErrorState
          message={weather.error ?? "Something went wrong."}
          onRetry={weather.refresh}
        />
      )}

      {status === "ready" && data && (
        <>
          <OfflineBanner
            isOnline={weather.isOnline}
            source={weather.source}
            fetchedAt={data.fetchedAt}
            error={weather.error}
            usingSavedLocation={weather.locationError !== null}
          />

          <div className="hero">
            <button
              className="refresh"
              type="button"
              onClick={weather.refresh}
              disabled={weather.isRefreshing || !weather.isOnline}
              aria-label="Refresh forecast"
            >
              <span className={weather.isRefreshing ? "spin" : undefined} aria-hidden="true">
                ↻
              </span>
            </button>
            <CurrentWeather data={data} />
          </div>
          <HourlyForecast data={data} />
          <DailyForecast data={data} />
          <DetailsGrid data={data} />

          <footer className="footer">
            Weather data by{" "}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo.com
            </a>
          </footer>
        </>
      )}
    </main>
  );
}
