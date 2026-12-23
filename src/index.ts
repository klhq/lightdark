// Manager
export { createThemeManager } from "./core/manager.js";

// System preference
export { getSystemMode, subscribeSystemMode } from "./core/system.js";

// DOM helpers
export { applyColorMode, applyTheme, disableTransitions } from "./core/dom.js";
export type { ApplyDomOptions } from "./core/dom.js";

// FOUC prevention
export { getThemeScript } from "./core/script.js";
export type { ThemeScriptOptions } from "./core/script.js";

// Storage adapters & SSR cookie helper
export { createLocalStorageAdapter } from "./core/storage.js";
export { createCookieStorageAdapter, parseThemeCookies } from "./core/cookie-storage.js";
export type {
  CookieStorageOptions,
  ParseThemeCookiesOptions,
  ParsedThemeCookies,
} from "./core/cookie-storage.js";

// Types
export type {
  ColorMode,
  ResolvedMode,
  ColorScheme,
  ThemeStorage,
  ThemeState,
  ThemeManagerOptions,
  ThemeManager,
} from "./core/types.js";
