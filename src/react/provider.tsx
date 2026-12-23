import { type ReactNode, useInsertionEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createThemeManager } from "../core/manager.js";
import type { ThemeManagerOptions } from "../core/types.js";
import { ThemeContext, type ThemeContextValue } from "./context.js";

export interface ThemeProviderProps<T extends string = string>
  extends Omit<ThemeManagerOptions<T>, "autoApply"> {
  children: ReactNode;
}

export function ThemeProvider<T extends string = string>({
  children,
  defaultMode,
  forcedMode,
  enableSystem,
  enableColorScheme,
  modeAttribute,
  modeValue,
  defaultTheme,
  forcedTheme,
  themes,
  themeAttribute,
  themeValue,
  storage,
  modeStorageKey,
  themeStorageKey,
  disableTransitionOnChange = false,
  nonce,
  target,
}: ThemeProviderProps<T>) {
  const manager = useMemo(
    () =>
      createThemeManager<T>({
        defaultMode,
        forcedMode,
        enableSystem,
        enableColorScheme,
        modeAttribute,
        modeValue,
        defaultTheme,
        forcedTheme,
        themes,
        themeAttribute,
        themeValue,
        storage,
        modeStorageKey,
        themeStorageKey,
        disableTransitionOnChange,
        nonce,
        target,
        autoApply: false,
      }),
    [
      defaultMode,
      forcedMode,
      enableSystem,
      enableColorScheme,
      modeAttribute,
      modeValue,
      defaultTheme,
      forcedTheme,
      themes,
      themeAttribute,
      themeValue,
      storage,
      modeStorageKey,
      themeStorageKey,
      disableTransitionOnChange,
      nonce,
      target,
    ],
  );

  const state = useSyncExternalStore(
    manager.subscribe,
    manager.getSnapshot,
    manager.getServerSnapshot,
  );

  const hasMounted = useRef(false);

  // An insertion effect runs before every layout and passive effect in the tree, so
  // descendants that read computed styles in an effect see the new colors.
  useInsertionEffect(() => {
    // Re-apply whenever mode, resolvedMode, or theme changes
    // (mode changes e.g. system -> dark can change color-scheme even when resolvedMode stays dark)
    void state.mode;
    void state.resolvedMode;
    void state.theme;
    const shouldDisable = hasMounted.current && disableTransitionOnChange;
    hasMounted.current = true;
    manager.apply({ disableTransitions: shouldDisable });
  }, [manager, state.mode, state.resolvedMode, state.theme, disableTransitionOnChange]);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      mode: state.mode,
      resolvedMode: state.resolvedMode,
      systemMode: state.systemMode,
      forcedMode: state.forcedMode,
      setMode: manager.setMode,
      theme: state.theme,
      themes: state.themes,
      forcedTheme: state.forcedTheme,
      setTheme: manager.setTheme as (theme: string | ((prev: string) => string)) => void,
    }),
    [state, manager],
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}
