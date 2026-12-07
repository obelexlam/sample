import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/**
 * True while the browser believes it has a network connection.
 * Updates when the device goes offline or comes back online.
 *
 * Note: `navigator.onLine` can say "online" while the connection is useless
 * (e.g. Wi-Fi without internet). That is fine here: the weather service
 * still falls back to the cache if the request fails.
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true, // server snapshot (unused in this client-only app)
  );
}
