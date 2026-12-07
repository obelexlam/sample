# Sky Track

Weather forecast app: current conditions, hourly forecast, 7-day forecast,
offline cache. Data from the [Open-Meteo API](https://open-meteo.com/).

Built as a web app (React + TypeScript + Vite, installable as a PWA) first,
then wrapped as an Android app with Capacitor.

## Run

```bash
npm install
npm run dev        # development server
npm run build      # type-check + production build into dist/
npm run preview    # serve the production build locally
```

Requires Node.js 20.19+ (Vite 7).

## Structure

```
src/
  api/         Open-Meteo and geocoding requests
  types/       JSON response + app model types
  services/    weather service, offline cache, location
  hooks/       useWeather, useGeolocation, useOnlineStatus
  utils/       weather code mapping, formatting
  components/  UI pieces
  styles/      global CSS and theme
```

## Android app (Capacitor)

The web build in `dist/` is wrapped in a native Android project by
[Capacitor](https://capacitorjs.com/). Inside the app the location comes from
Capacitor's Geolocation plugin and the service worker is switched off (the
files are already inside the APK).

### Requirements (Capacitor 9)

- Node.js 24 or newer
- Android Studio 2026.1.4 or newer (it brings its own JDK)
- An Android SDK platform, API 26 or higher (install in Android Studio:
  Tools → SDK Manager)
- An emulator (API 26+) or a phone with USB debugging turned on

Older tools? Use Capacitor 8 instead (Node 22, Android Studio 2025.2.1,
API 24): install the packages below with `@8` on the end, and the Geolocation
plugin as `@capacitor/geolocation@latest-8`.

### One-time setup

```bash
npm install
npm install @capacitor/core @capacitor/android @capacitor/geolocation
npm install -D @capacitor/cli

# optional: set your own appId in capacitor.config.ts now (it is permanent)

npm run build
npx cap add android
npm run android:sync     # build + copy into the app + add location permissions
npm run android:open     # opens Android Studio, then press Run
```

### After every code change

```bash
npm run android:sync
```

then press Run in Android Studio (or `npm run android:run` with a device
connected).

### Optional: app icon

`assets/` holds the icon sources. To generate all Android icon sizes:

```bash
npm install -D @capacitor/assets
npx capacitor-assets generate --android
```

### Test the offline cache

Run the app once with internet so a forecast is saved, then switch on
airplane mode and reopen the app. It should show the saved forecast with an
"offline" banner.
