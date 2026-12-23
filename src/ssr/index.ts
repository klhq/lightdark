// Pure server/edge entrypoint: no DOM, window, localStorage, or matchMedia code.
export { parseThemeCookies } from "../core/cookie-storage.js";
export type {
  ParseThemeCookiesOptions,
  ParsedThemeCookies,
} from "../core/cookie-storage.js";

export { getThemeScript } from "../core/script.js";
export type { ThemeScriptOptions } from "../core/script.js";

export type { ColorMode, ResolvedMode, ColorScheme } from "../core/types.js";
