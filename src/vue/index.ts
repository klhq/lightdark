import {
  type ComputedRef,
  type InjectionKey,
  type Plugin,
  type Ref,
  computed,
  getCurrentScope,
  inject,
  onScopeDispose,
  provide,
  readonly,
  ref,
  shallowRef,
} from "vue";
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

export interface UseThemeReturn<T extends string = string> {
  mode: ComputedRef<ColorMode>;
  resolvedMode: ComputedRef<ResolvedMode>;
  systemMode: ComputedRef<ResolvedMode | undefined>;
  forcedMode: ComputedRef<ResolvedMode | undefined>;
  theme: ComputedRef<T>;
  themes: ComputedRef<readonly T[]>;
  forcedTheme: ComputedRef<T | undefined>;
  setMode: ThemeManager<T>["setMode"];
  setTheme: ThemeManager<T>["setTheme"];
}

export const THEME_INJECTION_KEY: InjectionKey<UseThemeReturn<string>> = Symbol("klhapp-theme");

function createReactiveTheme<T extends string = string>(options?: ThemeManagerOptions<T>) {
  const manager = createThemeManager<T>(options);
  const state = shallowRef<ThemeState<T>>(manager.getSnapshot());
  const unsub = manager.subscribe(() => {
    state.value = manager.getSnapshot();
  });

  const api: UseThemeReturn<T> = {
    mode: computed(() => state.value.mode),
    resolvedMode: computed(() => state.value.resolvedMode),
    systemMode: computed(() => state.value.systemMode),
    forcedMode: computed(() => state.value.forcedMode),
    theme: computed(() => state.value.theme),
    themes: computed(() => state.value.themes),
    forcedTheme: computed(() => state.value.forcedTheme),
    setMode: manager.setMode,
    setTheme: manager.setTheme,
  };

  return {
    api,
    destroy() {
      unsub();
      manager.destroy();
    },
  };
}

/**
 * Vue 3 plugin that installs a reactive theme manager at the app level.
 */
export function createThemePlugin<T extends string = string>(
  options?: ThemeManagerOptions<T>,
): Plugin {
  return {
    install(app) {
      const { api, destroy } = createReactiveTheme<T>(options);
      app.provide(THEME_INJECTION_KEY, api as unknown as UseThemeReturn<string>);
      if (typeof app.onUnmount === "function") {
        app.onUnmount(destroy);
      } else {
        const origUnmount = app.unmount.bind(app);
        app.unmount = () => {
          destroy();
          origUnmount();
        };
      }
    },
  };
}

/**
 * Provides a reactive theme manager to descendant components via Vue `provide()`.
 */
export function provideTheme<T extends string = string>(
  options?: ThemeManagerOptions<T>,
): UseThemeReturn<T> {
  const { api, destroy } = createReactiveTheme<T>(options);
  provide(THEME_INJECTION_KEY, api as unknown as UseThemeReturn<string>);
  onScopeDispose(destroy);
  return api;
}

/**
 * Composable to access and control color mode and palette/theme in Vue 3.
 * Must be used within a component tree provided by `provideTheme()` or `createThemePlugin()`.
 */
export function useTheme<T extends string = string>(): UseThemeReturn<T> {
  const injected = inject(THEME_INJECTION_KEY);
  if (injected === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider or createThemePlugin");
  }
  return injected as unknown as UseThemeReturn<T>;
}

/**
 * Standalone Vue 3 composable for the OS color scheme preference.
 */
export function useSystemMode(): Readonly<Ref<ResolvedMode | undefined>> {
  const mode = ref<ResolvedMode | undefined>(getSystemMode());
  if (getCurrentScope()) {
    const unsub = subscribeSystemMode(() => {
      mode.value = getSystemMode();
    });
    onScopeDispose(unsub);
  }
  return readonly(mode);
}

export type { ColorMode, ResolvedMode, ColorScheme, ThemeStorage, ThemeState, ThemeManagerOptions };
