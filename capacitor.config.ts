import type { CapacitorConfig } from "@capacitor/cli";

// Capacitor wraps the built web app (dist/) in a native Android project.
//
// appId is the app's permanent identity on Android and the Play Store.
// Change it to your own reverse-domain name BEFORE running `npx cap add android`
// (changing it afterwards means editing the android/ folder by hand).
const config: CapacitorConfig = {
  appId: "com.skytrack.weather",
  appName: "Sky Track",
  webDir: "dist",
};

export default config;
