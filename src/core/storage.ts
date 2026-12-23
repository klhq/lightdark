import type { ThemeStorage } from "./types.js";

/**
 * Creates a key-aware ThemeStorage adapter backed by `window.localStorage`.
 * SSR-safe: no-ops when `window` or `localStorage` is unavailable.
 *
 * Subscribers are notified on:
 * - Same-tab writes via `set(key, value)`
 * - Cross-tab writes via the `storage` event
 */
export function createLocalStorageAdapter(): ThemeStorage {
  const listeners = new Set<readonly [key: string, callback: () => void]>();

  function emit(key: string) {
    for (const [listenerKey, callback] of listeners) {
      if (listenerKey === key) callback();
    }
  }

  return {
    get(key: string): string | null {
      if (typeof window === "undefined") return null;
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },

    set(key: string, value: string): void {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(key, value);
      } catch {
        // localStorage may be unavailable (private browsing, quota exceeded, etc.)
      }
      emit(key);
    },

    subscribe(key: string, callback: () => void): () => void {
      if (typeof window === "undefined") return () => {};

      const listener = [key, callback] as const;
      listeners.add(listener);

      const handler = (e: StorageEvent) => {
        if (e.key === key || e.key === null) {
          callback();
        }
      };
      window.addEventListener("storage", handler);

      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", handler);
      };
    },
  };
}
