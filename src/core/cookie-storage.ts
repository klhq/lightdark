import {
  DEFAULT_MODE,
  DEFAULT_MODE_STORAGE_KEY,
  DEFAULT_THEME_STORAGE_KEY,
  SYSTEM_MODE,
} from "./constants.js";
import type { ColorMode, ColorScheme, ResolvedMode, ThemeStorage } from "./types.js";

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

export interface ParseThemeCookiesOptions<T extends string = string> {
  /** Cookie name for color mode. @default 'color-mode' */
  modeStorageKey?: string;
  /** Cookie name for palette/theme. @default 'theme' */
  themeStorageKey?: string;
  /** Fallback color mode when cookie is missing or invalid. @default 'system' */
  defaultMode?: ColorMode;
  /** Fallback palette/theme when cookie is missing or invalid. Defaults to `themes[0]` when `themes` is non-empty, otherwise `''`. */
  defaultTheme?: T;
  /** Optional allowlist of valid palette/theme names. When non-empty, unknown values fall back to `defaultTheme`. */
  themes?: readonly T[];
}

export interface ParsedThemeCookies<T extends string = string> {
  /** Parsed color mode ('light' | 'dark' | 'system'), falling back to `defaultMode`. */
  mode: ColorMode;
  /** Resolved color mode ('light' | 'dark') when determinable on the server, or `undefined` when `mode === 'system'`. */
  resolvedMode: ResolvedMode | undefined;
  /** CSS `color-scheme` value for `<html style={{ colorScheme }}>` ('light' | 'dark' | 'light dark'). */
  colorScheme: ColorScheme;
  /** Parsed palette/theme name, falling back to `defaultTheme`. */
  theme: T;
}

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function readCookieFromString(cookieString: string, key: string): string | null {
  if (!cookieString) return null;
  const encodedKey = encodeURIComponent(key);

  for (const part of cookieString.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;

    const rawName = trimmed.slice(0, eqIndex).trim();
    if (rawName === key || rawName === encodedKey) {
      return safeDecode(trimmed.slice(eqIndex + 1).trim());
    }
  }

  return null;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  return readCookieFromString(document.cookie, name);
}

/**
 * Parses an HTTP `Cookie` header string on the server to extract initial `mode`,
 * `resolvedMode`, and `theme` for zero-flash SSR rendering.
 */
export function parseThemeCookies<T extends string = string>(
  cookieHeader: string | null | undefined,
  options: ParseThemeCookiesOptions<T> = {},
): ParsedThemeCookies<T> {
  const {
    modeStorageKey = DEFAULT_MODE_STORAGE_KEY,
    themeStorageKey = DEFAULT_THEME_STORAGE_KEY,
    defaultMode = DEFAULT_MODE,
    themes = [] as readonly T[],
    defaultTheme = (themes[0] ?? "") as T,
  } = options;

  const header = cookieHeader ?? "";
  const rawMode = readCookieFromString(header, modeStorageKey);
  const mode: ColorMode =
    rawMode === "light" || rawMode === "dark" || rawMode === "system" ? rawMode : defaultMode;

  const resolvedMode: ResolvedMode | undefined = mode === SYSTEM_MODE ? undefined : mode;
  const colorScheme: ColorScheme = mode === SYSTEM_MODE ? "light dark" : mode;

  const rawTheme = readCookieFromString(header, themeStorageKey);
  let theme: T = defaultTheme;
  if (rawTheme) {
    if (themes.length === 0 || themes.includes(rawTheme as T)) {
      theme = rawTheme as T;
    }
  }

  return { mode, resolvedMode, colorScheme, theme };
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
