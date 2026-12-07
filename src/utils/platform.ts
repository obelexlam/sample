// Detects whether the app is running inside the Capacitor Android shell
// (true) or in a normal browser (false).
//
// Capacitor injects `window.Capacitor` into its WebView. Checking for it
// directly means the web build does not depend on any Capacitor package just
// to ask this question.

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
}

export function isNativePlatform(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}
