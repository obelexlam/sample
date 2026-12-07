import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App";
import { isNativePlatform } from "./utils/platform";
import "./styles/global.css";
import "./styles/theme.css";
import "./styles/components.css";

if (isNativePlatform()) {
  // Inside the Android app the files are already bundled in the APK, so no
  // service worker is needed. A leftover one could also keep serving an old
  // copy of the app after an update, so remove any that exists.
  void navigator.serviceWorker?.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => void registration.unregister());
  });
} else {
  // In a browser the service worker makes the app shell work offline.
  registerSW({ immediate: true });
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
