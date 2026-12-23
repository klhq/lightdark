import { useContext } from "react";
import type { ColorMode, ResolvedMode } from "../core/types.js";
import { ThemeContext } from "./context.js";

export interface UseThemeReturn<T extends string = string> {
  /** User's selected color mode ('light' | 'dark' | 'system'). */
  mode: ColorMode;
  /** Resolved color mode actually applied to the DOM ('light' | 'dark'). */
  resolvedMode: ResolvedMode;
  /** Current OS color scheme preference ('light' | 'dark' | undefined on server). */
  systemMode: ResolvedMode | undefined;
  /** Forced color mode for the current page/tree, if set. */
  forcedMode: ResolvedMode | undefined;
  /** Set a new color mode. Accepts a value or an updater function. */
  setMode: (mode: ColorMode | ((prev: ColorMode) => ColorMode)) => void;
  /** User's selected palette/theme name (or '' if unused). */
  theme: T;
  /** Available palette/theme names. */
  themes: readonly T[];
  /** Forced palette/theme for the current page/tree, if set. */
  forcedTheme: T | undefined;
  /** Set a new palette/theme. Accepts a value or an updater function. */
  setTheme: (theme: T | ((prev: T) => T)) => void;
}

/**
 * Hook to access and control color mode and palette/theme.
 * Must be used within a ThemeProvider.
 */
export function useTheme<T extends string = string>(): UseThemeReturn<T> {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return {
    mode: context.mode,
    resolvedMode: context.resolvedMode,
    systemMode: context.systemMode,
    forcedMode: context.forcedMode,
    setMode: context.setMode,
    theme: context.theme as T,
    themes: context.themes as readonly T[],
    forcedTheme: context.forcedTheme as T | undefined,
    setTheme: context.setTheme as (theme: T | ((prev: T) => T)) => void,
  };
}
