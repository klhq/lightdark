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
  const theme = (
    rawTheme && (themes.length === 0 || themes.includes(rawTheme as T)) ? rawTheme : defaultTheme
  ) as T;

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

  const listeners = new Set<readonly [key: string, callback: () => void]>();
  let channel: BroadcastChannel | null = null;

  function emit(key: string) {
    for (const [listenerKey, callback] of listeners) {
      if (listenerKey === key) callback();
    }
  }

  function getChannel(): BroadcastChannel | null {
    if (!channel && typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(channelName);
    }
    return channel;
  }

  return {
    get: getCookie,

    set(key: string, value: string): void {
      if (typeof document === "undefined") return;

      const pair = `${encodeURIComponent(key)}=${encodeURIComponent(value)}`;
      document.cookie = `${pair};path=${path};max-age=${maxAge};SameSite=${sameSite}${secure ? ";Secure" : ""}`;

      emit(key);
      getChannel()?.postMessage({ key, value });
    },

    subscribe(key: string, callback: () => void): () => void {
      if (typeof window === "undefined") return () => {};

      const listener = [key, callback] as const;
      listeners.add(listener);

      const bc = getChannel();
      const handler = ({ data }: MessageEvent) => {
        if (data && data.key !== key) return;
        // Browsers can deliver the message before this tab's process sees the new cookie,
        // so read again, for about a second, until it shows up.
        const read = (delay: number) => {
          if (!listeners.has(listener)) return;
          callback();
          if (data && delay < 1000 && getCookie(key) !== data.value) {
            setTimeout(read, delay, delay * 2);
          }
        };
        read(20);
      };
      bc?.addEventListener("message", handler);

      return () => {
        listeners.delete(listener);
        bc?.removeEventListener("message", handler);
        if (!listeners.size) {
          channel?.close();
          channel = null;
        }
      };
    },
  };
}
