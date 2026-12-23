import { getThemeScript, type ThemeScriptOptions } from "../core/script.js";

export { parseThemeCookies } from "../core/cookie-storage.js";
export type {
  ParseThemeCookiesOptions,
  ParsedThemeCookies,
} from "../core/cookie-storage.js";
export type { ColorMode, ResolvedMode, ColorScheme } from "../core/types.js";

export interface AstroThemeScriptOptions extends ThemeScriptOptions {
  /**
   * Re-apply mode, color-scheme, and theme on Astro ClientRouter (`astro:after-swap`)
   * transitions to prevent flash during View Transitions.
   * @default true
   */
  persistOnSwap?: boolean;
}

/**
 * Generates an inline FOUC-prevention script tailored for Astro.
 * Runs immediately before first paint and (when `persistOnSwap` is true)
 * re-applies on `astro:after-swap` without attaching duplicate listeners.
 */
export function getAstroThemeScript(options: AstroThemeScriptOptions = {}): string {
  const { persistOnSwap = true, ...scriptOptions } = options;
  const baseScript = getThemeScript(scriptOptions);

  if (!persistOnSwap) {
    return baseScript;
  }

  return `(function(){var apply=function(){${baseScript};};apply();window.__klhappThemeApply=apply;if(!window.__klhappThemeSwap){window.__klhappThemeSwap=1;document.addEventListener('astro:after-swap',function(){if(window.__klhappThemeApply)window.__klhappThemeApply();});}})()`;
}
