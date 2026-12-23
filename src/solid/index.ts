import {
  type Accessor,
  type Component,
  createComponent,
  createContext,
  createMemo,
  createSignal,
  onCleanup,
  useContext,
} from "solid-js";
import { createThemeManager } from "../core/manager.js";
import { getSystemMode, subscribeSystemMode } from "../core/system.js";
import type {
  ColorMode,
  ColorScheme,
  ResolvedMode,
  ThemeManager,
  ThemeManagerOptions,
  ThemeState,
  ThemeStorage,
} from "../core/types.js";

/** Solid 1 names this type `JSX.Element` and Solid 2 names it `Element`, so derive it. */
type SolidElement = ReturnType<typeof createComponent>;

export interface UseThemeReturn<T extends string = string> {
  mode: Accessor<ColorMode>;
  resolvedMode: Accessor<ResolvedMode>;
  systemMode: Accessor<ResolvedMode | undefined>;
  forcedMode: Accessor<ResolvedMode | undefined>;
  theme: Accessor<T>;
  themes: Accessor<readonly T[]>;
  forcedTheme: Accessor<T | undefined>;
  setMode: ThemeManager<T>["setMode"];
  setTheme: ThemeManager<T>["setTheme"];
}

export interface ThemeProviderProps<T extends string = string> extends ThemeManagerOptions<T> {
  children?: SolidElement;
}

const ThemeContext = createContext<UseThemeReturn<string> | null>(null);

/**
 * SolidJS provider component backed by `createThemeManager`.
 * Compatible with both Solid 1.8+ and Solid 2.x without JSX.
 */
export function ThemeProvider<T extends string = string>(
  props: ThemeProviderProps<T>,
): SolidElement {
  const manager = createThemeManager<T>({
    defaultMode: props.defaultMode,
    forcedMode: props.forcedMode,
    enableSystem: props.enableSystem,
    enableColorScheme: props.enableColorScheme,
    modeAttribute: props.modeAttribute,
    modeValue: props.modeValue,
    defaultTheme: props.defaultTheme,
    forcedTheme: props.forcedTheme,
    themes: props.themes,
    themeAttribute: props.themeAttribute,
    themeValue: props.themeValue,
    storage: props.storage,
    modeStorageKey: props.modeStorageKey,
    themeStorageKey: props.themeStorageKey,
    disableTransitionOnChange: props.disableTransitionOnChange,
    nonce: props.nonce,
    target: props.target,
    autoApply: props.autoApply,
  });
  const [state, setState] = createSignal<ThemeState<T>>(manager.getSnapshot());
  const unsub = manager.subscribe(() => setState(() => manager.getSnapshot()));

  onCleanup(() => {
    unsub();
    manager.destroy();
  });

  const api: UseThemeReturn<T> = {
    mode: createMemo(() => state().mode),
    resolvedMode: createMemo(() => state().resolvedMode),
    systemMode: createMemo(() => state().systemMode),
    forcedMode: createMemo(() => state().forcedMode),
    theme: createMemo(() => state().theme),
    themes: createMemo(() => state().themes),
    forcedTheme: createMemo(() => state().forcedTheme),
    setMode: manager.setMode,
    setTheme: manager.setTheme,
  };

  // Solid 1 has `Context.Provider`. In Solid 2 the context is itself the provider.
  const Provider = ("Provider" in ThemeContext
    ? ThemeContext.Provider
    : ThemeContext) as unknown as Component<{
    value: UseThemeReturn<string>;
    children?: SolidElement;
  }>;

  return createComponent(Provider, {
    value: api as unknown as UseThemeReturn<string>,
    get children(): SolidElement {
      return props.children;
    },
  });
}

/**
 * SolidJS primitive to access and control color mode and palette/theme.
 * Must be used within a `ThemeProvider`.
 */
export function useTheme<T extends string = string>(): UseThemeReturn<T> {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx as unknown as UseThemeReturn<T>;
}

/**
 * Standalone SolidJS primitive for the OS color scheme preference.
 */
export function useSystemMode(): Accessor<ResolvedMode | undefined> {
  const [mode, setMode] = createSignal<ResolvedMode | undefined>(getSystemMode());
  const unsub = subscribeSystemMode(() => setMode(getSystemMode()));
  onCleanup(unsub);
  return mode;
}

export type { ColorMode, ResolvedMode, ColorScheme, ThemeStorage, ThemeState, ThemeManagerOptions };
