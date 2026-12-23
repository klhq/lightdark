import { type ComponentChildren, createContext, h } from "preact";
import { useContext, useEffect, useMemo, useRef, useState } from "preact/hooks";
import { createThemeManager } from "../core/manager.js";
import { getThemeScript, type ThemeScriptOptions } from "../core/script.js";
import { getSystemMode, subscribeSystemMode } from "../core/system.js";
import type {
  ColorMode,
  ColorScheme,
  ResolvedMode,
  ThemeManagerOptions,
  ThemeState,
  ThemeStorage,
} from "../core/types.js";

export interface UseThemeReturn<T extends string = string> {
  mode: ColorMode;
  resolvedMode: ResolvedMode;
  systemMode: ResolvedMode | undefined;
  forcedMode: ResolvedMode | undefined;
  setMode: (mode: ColorMode | ((prev: ColorMode) => ColorMode)) => void;
  theme: T;
  themes: readonly T[];
  forcedTheme: T | undefined;
  setTheme: (theme: T | ((prev: T) => T)) => void;
}

export interface ThemeProviderProps<T extends string = string>
  extends Omit<ThemeManagerOptions<T>, "autoApply"> {
  children?: ComponentChildren;
}

export interface ThemeScriptProps extends ThemeScriptOptions {
  /** Nonce for inline script CSP. */
  nonce?: string;
}

const ThemeContext = createContext<UseThemeReturn<string> | undefined>(undefined);

/**
 * Preact provider component backed by `createThemeManager`.
 * Written without JSX so it never conflicts with React JSX builds.
 */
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

  const [state, setState] = useState<ThemeState<T>>(() => manager.getSnapshot());
  const hasMounted = useRef(false);

  useEffect(() => {
    setState(manager.getSnapshot());
    const unsub = manager.subscribe(() => {
      setState(manager.getSnapshot());
    });
    return () => {
      unsub();
      manager.destroy();
    };
  }, [manager]);

  useEffect(() => {
    void state.mode;
    void state.resolvedMode;
    void state.theme;
    const shouldDisable = hasMounted.current && disableTransitionOnChange;
    hasMounted.current = true;
    manager.apply({ disableTransitions: shouldDisable });
  }, [manager, state.mode, state.resolvedMode, state.theme, disableTransitionOnChange]);

  const contextValue = useMemo<UseThemeReturn<string>>(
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

  return h(ThemeContext.Provider, { value: contextValue }, children);
}

/**
 * Preact hook to access and control color mode and palette/theme.
 * Must be used within a `ThemeProvider`.
 */
export function useTheme<T extends string = string>(): UseThemeReturn<T> {
  const ctx = useContext(ThemeContext);
  if (ctx === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx as unknown as UseThemeReturn<T>;
}

/**
 * Standalone Preact hook for the OS color scheme preference.
 */
export function useSystemMode(): ResolvedMode | undefined {
  const [mode, setMode] = useState<ResolvedMode | undefined>(() => getSystemMode());

  useEffect(() => {
    setMode(getSystemMode());
    return subscribeSystemMode(() => {
      setMode(getSystemMode());
    });
  }, []);

  return mode;
}

/**
 * Preact component that renders a `<script>` tag with the FOUC prevention script.
 */
export function ThemeScript(props: ThemeScriptProps) {
  const { nonce, ...scriptProps } = props;
  return h("script", {
    nonce,
    dangerouslySetInnerHTML: {
      __html: getThemeScript(scriptProps),
    },
  });
}

export type { ColorMode, ResolvedMode, ColorScheme, ThemeStorage, ThemeState };
