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

export interface ReadableStore<V> {
  subscribe(run: (value: V) => void): () => void;
}

export interface ThemeStore<T extends string = string>
  extends ReadableStore<ThemeState<T>>,
    Pick<
      ThemeManager<T>,
      "getSnapshot" | "getServerSnapshot" | "setMode" | "setTheme" | "apply" | "destroy"
    > {}

/**
 * Creates a Svelte-compatible readable store (`$theme`) backed by `createThemeManager`.
 * Works with both Svelte 4 and Svelte 5 with zero framework runtime dependency.
 */
export function createThemeStore<T extends string = string>(
  options?: ThemeManagerOptions<T>,
): ThemeStore<T> {
  const manager = createThemeManager<T>(options);

  return {
    subscribe(run: (value: ThemeState<T>) => void): () => void {
      run(manager.getSnapshot());
      return manager.subscribe(() => {
        run(manager.getSnapshot());
      });
    },
    getSnapshot: manager.getSnapshot,
    getServerSnapshot: manager.getServerSnapshot,
    setMode: manager.setMode,
    setTheme: manager.setTheme,
    apply: manager.apply,
    destroy: manager.destroy,
  };
}

/**
 * Standalone Svelte-compatible readable store for the OS color scheme preference.
 * Emits `'light' | 'dark' | undefined` (`undefined` on the server).
 */
export const systemMode: ReadableStore<ResolvedMode | undefined> = {
  subscribe(run: (value: ResolvedMode | undefined) => void): () => void {
    run(getSystemMode());
    return subscribeSystemMode(() => {
      run(getSystemMode());
    });
  },
};

export type { ColorMode, ResolvedMode, ColorScheme, ThemeStorage, ThemeState, ThemeManagerOptions };
