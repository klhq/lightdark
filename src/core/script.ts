import {
  DEFAULT_MODE,
  DEFAULT_MODE_ATTRIBUTE,
  DEFAULT_MODE_STORAGE_KEY,
  DEFAULT_THEME_ATTRIBUTE,
  DEFAULT_THEME_STORAGE_KEY,
  MEDIA_QUERY,
} from "./constants.js";
import type { ColorMode, ResolvedMode } from "./types.js";

export interface ThemeScriptOptions {
  /** Storage backend to read from before hydration. @default 'localStorage' */
  storage?: "localStorage" | "cookie";
  /** Storage key for color mode. @default 'color-mode' */
  modeStorageKey?: string;
  /** Storage key for palette/theme. @default 'theme' */
  themeStorageKey?: string;
  /** Default color mode. @default 'system' */
  defaultMode?: ColorMode;
  /** Force a specific color mode without reading storage. */
  forcedMode?: ResolvedMode;
  /** Available palette/theme names. When non-empty, unknown stored values fall back to `defaultTheme`. @default [] */
  themes?: readonly string[];
  /** Default palette/theme. Defaults to `themes[0]` when `themes` is non-empty, otherwise `''`. */
  defaultTheme?: string;
  /** Force a specific palette/theme without reading storage. */
  forcedTheme?: string;
  /** HTML attribute(s) for color mode. @default 'class' */
  modeAttribute?: string | string[];
  /** Optional mapping from resolvedMode to custom attribute/class values. */
  modeValue?: Partial<Record<ResolvedMode, string>>;
  /** HTML attribute(s) for palette/theme. @default 'data-theme' */
  themeAttribute?: string | string[];
  /** Optional mapping from theme names to custom attribute/class values. */
  themeValue?: Record<string, string>;
  /** Enable system preference detection. @default true */
  enableSystem?: boolean;
  /** Set style.colorScheme on documentElement. @default true */
  enableColorScheme?: boolean;
}

const safeJsonStringify = (val: unknown) => JSON.stringify(val).replace(/</g, "\\u003c");

/**
 * Returns a self-executing JS string that prevents FOUC by reading
 * `mode` and `theme` from localStorage or cookies and applying them
 * (plus CSS `color-scheme`) to `<html>` before first paint.
 */
export function getThemeScript(options?: ThemeScriptOptions): string {
  const {
    storage = "localStorage",
    modeStorageKey = DEFAULT_MODE_STORAGE_KEY,
    themeStorageKey = DEFAULT_THEME_STORAGE_KEY,
    defaultMode = DEFAULT_MODE,
    forcedMode,
    themes = [],
    defaultTheme = themes[0] ?? "",
    forcedTheme,
    modeAttribute = DEFAULT_MODE_ATTRIBUTE,
    modeValue,
    themeAttribute = DEFAULT_THEME_ATTRIBUTE,
    themeValue,
    enableSystem = true,
    enableColorScheme = true,
  } = options ?? {};

  const modeAttrs = Array.isArray(modeAttribute) ? modeAttribute : [modeAttribute];
  const themeAttrs = Array.isArray(themeAttribute) ? themeAttribute : [themeAttribute];
  const mv = modeValue ? safeJsonStringify(modeValue) : "0";
  const tv = themeValue ? safeJsonStringify(themeValue) : "0";

  // Matches raw and URL-encoded cookie names, like `parseThemeCookies`.
  const reader =
    storage === "cookie"
      ? `var r=function(k){var v=null;document.cookie.split('; ').forEach(function(c){var i=c.indexOf('='),n=c.slice(0,i);if(v===null&&(n===k||n===encodeURIComponent(k)))v=decodeURIComponent(c.slice(i+1));});return v;};`
      : `var r=function(k){return localStorage.getItem(k);};`;

  // g: map a name to its attribute value.
  // p: write one axis, removing the axis's other known classes first (mirrors `applyAxis`).
  const helpers = `var g=function(o,k){return o&&{}.hasOwnProperty.call(o,k)?o[k]:k;};var p=function(l,o,x,ks){var v=g(o,x);l.forEach(function(a){if(a==='class'){ks.forEach(function(k){k=g(o,k);if(k)d.classList.remove(k);});if(v)d.classList.add(v);}else if(v)d.setAttribute(a,v);else d.removeAttribute(a);});};`;

  const modeExpr = forcedMode
    ? safeJsonStringify(forcedMode)
    : `r(${safeJsonStringify(modeStorageKey)})`;
  const themeExpr = forcedTheme
    ? safeJsonStringify(forcedTheme)
    : `r(${safeJsonStringify(themeStorageKey)});if(t===null||ts.length&&ts.indexOf(t)<0)t=${safeJsonStringify(defaultTheme)}`;
  const systemExpr = enableSystem
    ? `window.matchMedia(${JSON.stringify(MEDIA_QUERY)}).matches?'dark':'light'`
    : `'${defaultMode === "dark" ? "dark" : "light"}'`;

  return `(function(){try{var d=document.documentElement;${reader}${helpers}var ts=${safeJsonStringify(themes)};var m=${modeExpr};if(m!=='light'&&m!=='dark'&&m!=='system')m=${safeJsonStringify(defaultMode)};var cs=0;if(m==='system'){cs=${enableSystem}&&'light dark';m=${systemExpr};}p(${safeJsonStringify(modeAttrs)},${mv},m,['light','dark']);if(${enableColorScheme}){d.style.colorScheme=cs||m;}var t=${themeExpr};if(t)p(${safeJsonStringify(themeAttrs)},${tv},t,ts);}catch(e){}})()`;
}
