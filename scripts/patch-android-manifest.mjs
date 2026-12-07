// Adds the permissions Sky Track needs to the Android manifest that
// `npx cap add android` generates. Safe to run repeatedly: anything already
// present is left alone.
//
// Usage:  node scripts/patch-android-manifest.mjs [path/to/AndroidManifest.xml]

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const manifestPath = resolve(
  process.argv[2] ?? "android/app/src/main/AndroidManifest.xml",
);

const LINES = [
  // Needed to download the forecast.
  { key: "android.permission.INTERNET", xml: '<uses-permission android:name="android.permission.INTERNET" />' },
  // Needed for the device location (approximate is enough for weather).
  { key: "android.permission.ACCESS_COARSE_LOCATION", xml: '<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />' },
  { key: "android.permission.ACCESS_FINE_LOCATION", xml: '<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />' },
  // Lets the app install on devices without a GPS chip: coarse location still works.
  { key: "android.hardware.location.gps", xml: '<uses-feature android:name="android.hardware.location.gps" android:required="false" />' },
];

if (!existsSync(manifestPath)) {
  console.error(`Manifest not found: ${manifestPath}`);
  console.error("Run `npx cap add android` first, then run this script again.");
  process.exit(1);
}

let xml = readFileSync(manifestPath, "utf8");
const closeTag = xml.lastIndexOf("</manifest>");
if (closeTag === -1) {
  console.error(`Not a valid manifest (no </manifest>): ${manifestPath}`);
  process.exit(1);
}

const added = [];
for (const { key, xml: line } of LINES) {
  if (xml.includes(`"${key}"`)) continue; // already declared
  const insertAt = xml.lastIndexOf("</manifest>");
  xml = `${xml.slice(0, insertAt)}    ${line}\n${xml.slice(insertAt)}`;
  added.push(key);
}

if (added.length === 0) {
  console.log("Android manifest already has everything it needs.");
} else {
  writeFileSync(manifestPath, xml);
  console.log(`Added to ${manifestPath}:`);
  for (const key of added) console.log(`  + ${key}`);
}
