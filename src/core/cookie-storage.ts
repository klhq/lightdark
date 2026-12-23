import type { ThemeStorage } from "./types.js";

export interface CookieStorageOptions {
  /** Cookie path. @default '/' */
  path?: string;
  /** Max-age in seconds. @default 31536000 (1 year) */
  maxAge?: number;
  /** SameSite attribute. @default 'Lax' */
  sameSite?: "Strict" | "Lax" | "None";
  /** Secure flag — required when sameSite is 'None'. @default false */
  secure?: boolean;
  /** BroadcastChannel name for cross-tab sync. @default 'klhapp-theme' */
  channelName?: string;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`),
  );
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * Creates a key-aware ThemeStorage adapter backed by `document.cookie`.
 * SSR-safe: `get()` returns `null` on the server, `set()` is a no-op.
 * Cross-tab sync uses `BroadcastChannel` where available.
 */
export function createCookieStorageAdapter(options: CookieStorageOptions = {}): ThemeStorage {
  const {
    path = "/",
    maxAge = 31536000,
    sameSite = "Lax",
    secure = false,
    channelName = "klhapp-theme",
  } = options;

  const listenersByKey = new Map<string, Set<() => void>>();
  let channel: BroadcastChannel | null = null;
  let totalListeners = 0;

  function emit(key: string) {
    const listeners = listenersByKey.get(key);
    if (!listeners) return;
    for (const listener of listeners) {
      listener();
    }
  }

  function getChannel(): BroadcastChannel | null {
    if (channel) return channel;
    if (typeof BroadcastChannel === "undefined") return null;
    channel = new BroadcastChannel(channelName);
    return channel;
  }

  return {
    get(key: string): string | null {
      return getCookie(key);
    },

    set(key: string, value: string): void {
      if (typeof document === "undefined") return;

      const parts = [
        `${encodeURIComponent(key)}=${encodeURIComponent(value)}`,
        `path=${path}`,
        `max-age=${maxAge}`,
        `SameSite=${sameSite}`,
      ];
      if (secure) parts.push("Secure");

      document.cookie = parts.join(";");

      emit(key);
      getChannel()?.postMessage({ key, value });
    },

    subscribe(key: string, callback: () => void): () => void {
      if (typeof window === "undefined") return () => {};

      let listeners = listenersByKey.get(key);
      if (!listeners) {
        listeners = new Set();
        listenersByKey.set(key, listeners);
      }
      listeners.add(callback);
      totalListeners += 1;

      const bc = getChannel();
      const handler = (e: MessageEvent) => {
        if (!e.data || e.data.key === key) {
          callback();
        }
      };
      bc?.addEventListener("message", handler);

      return () => {
        if (listeners?.delete(callback)) {
          totalListeners -= 1;
        }
        if (listeners?.size === 0) {
          listenersByKey.delete(key);
        }
        bc?.removeEventListener("message", handler);
        if (totalListeners === 0 && channel) {
          channel.close();
          channel = null;
        }
      };
    },
  };
}
