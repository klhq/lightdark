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

// Storage adapters
export { createLocalStorageAdapter } from "./core/storage.js";
export { createCookieStorageAdapter } from "./core/cookie-storage.js";
export type { CookieStorageOptions } from "./core/cookie-storage.js";

// Types
export type {
  ColorMode,
  ResolvedMode,
  ThemeStorage,
  ThemeState,
  ThemeManagerOptions,
  ThemeManager,
} from "./core/types.js";
