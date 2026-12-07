import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// The PWA plugin generates a service worker that caches the app shell,
// so the app itself opens offline. Forecast data is cached separately
// (IndexedDB) by src/services/cache.ts.
export default defineConfig({
  // Relative base so the built files also load inside a Capacitor WebView.
  base: "./",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon.svg"],
      manifest: false, // we ship our own public/manifest.webmanifest
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,webmanifest}"],
        navigateFallback: "index.html",
      },
    }),
  ],
});
