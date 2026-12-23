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
  /** Default palette/theme. @default '' */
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
    defaultTheme = "",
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

  const reader =
    storage === "cookie"
      ? `var r=function(k){var m=document.cookie.match(new RegExp('(?:^|; )'+k.replace(/[.*+?^\${}()|[\\]\\\\]/g,'\\\\$&')+'=([^;]*)'));return m?decodeURIComponent(m[1]):null;};`
      : `var r=function(k){return localStorage.getItem(k);};`;

  const modeExpr = forcedMode ? safeJsonStringify(forcedMode) : "r(mk)";
  const themeExpr = forcedTheme ? safeJsonStringify(forcedTheme) : "r(tk)||dt";

  return `(function(){try{var d=document.documentElement;${reader}var mk=${safeJsonStringify(modeStorageKey)};var tk=${safeJsonStringify(themeStorageKey)};var dm=${safeJsonStringify(defaultMode)};var dt=${safeJsonStringify(defaultTheme)};var ma=${safeJsonStringify(modeAttrs)};var ta=${safeJsonStringify(themeAttrs)};var mv=${mv};var tv=${tv};var es=${enableSystem};var ecs=${enableColorScheme};var m=${modeExpr};if(m!=='light'&&m!=='dark'&&m!=='system'){m=dm;}var cs=m==='system'&&es?'light dark':0;if(m==='system'){m=es&&window.matchMedia(${JSON.stringify(MEDIA_QUERY)}).matches?'dark':(es?'light':(dm==='dark'?'dark':'light'));}var mVal=mv&&Object.prototype.hasOwnProperty.call(mv,m)?mv[m]:m;ma.forEach(function(a){if(a==='class'){if(mVal)d.classList.add(mVal);}else if(mVal){d.setAttribute(a,mVal);}});if(ecs){d.style.colorScheme=cs||m;}var t=${themeExpr};if(t){var tVal=tv&&Object.prototype.hasOwnProperty.call(tv,t)?tv[t]:t;ta.forEach(function(a){if(a==='class'){if(tVal)d.classList.add(tVal);}else if(tVal){d.setAttribute(a,tVal);}});}}catch(e){}})()`;
}
