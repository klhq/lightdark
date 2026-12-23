// Components
export { ThemeProvider } from "./provider.js";
export type { ThemeProviderProps } from "./provider.js";

// Hooks
export { useTheme } from "./use-theme.js";
export type { UseThemeReturn } from "./use-theme.js";
export { useSystemMode } from "./use-system-mode.js";

// FOUC prevention
export { ThemeScript } from "./script.js";
export type { ThemeScriptProps } from "./script.js";

// Shared types
export type {
  ColorMode,
  ResolvedMode,
  ColorScheme,
  ThemeStorage,
  ThemeState,
} from "../core/types.js";
