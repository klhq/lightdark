import {
  DEFAULT_MODE,
  DEFAULT_MODE_ATTRIBUTE,
  DEFAULT_MODE_STORAGE_KEY,
  DEFAULT_THEME_ATTRIBUTE,
  DEFAULT_THEME_STORAGE_KEY,
  SYSTEM_MODE,
} from "./constants.js";
import { applyColorMode, applyTheme, disableTransitions } from "./dom.js";
import { createLocalStorageAdapter } from "./storage.js";
import { getSystemMode, subscribeSystemMode } from "./system.js";
import type {
  ColorMode,
  ResolvedMode,
  ThemeManager,
  ThemeManagerOptions,
  ThemeState,
} from "./types.js";

function isColorMode(value: string | null): value is ColorMode {
  return value === "light" || value === "dark" || value === "system";
}

function resolveMode(
  mode: ColorMode,
  enableSystem: boolean,
  systemMode: ResolvedMode | undefined,
  defaultMode: ColorMode,
): ResolvedMode {
  if (mode === SYSTEM_MODE) {
    return (enableSystem && systemMode) || (defaultMode === "dark" ? "dark" : "light");
  }
  return mode;
}

/**
 * Creates a framework-agnostic theme & color-mode manager.
 *
 * Manages two orthogonal axes:
 * - `mode`: 'light' | 'dark' | 'system' → resolves to `resolvedMode` ('light' | 'dark')
 *   and drives CSS `color-scheme` + `modeAttribute`.
 * - `theme`: optional palette/theme name → drives `themeAttribute`.
 */
export function createThemeManager<T extends string = string>(
  options: ThemeManagerOptions<T> = {},
): ThemeManager<T> {
  const {
    defaultMode = DEFAULT_MODE,
    forcedMode,
    enableSystem = true,
    enableColorScheme = true,
    modeAttribute = DEFAULT_MODE_ATTRIBUTE,
    modeValue,
    themes = [] as readonly T[],
    defaultTheme = (themes[0] ?? "") as T,
    forcedTheme,
    themeAttribute = DEFAULT_THEME_ATTRIBUTE,
    themeValue,
    storage = createLocalStorageAdapter(),
    modeStorageKey = DEFAULT_MODE_STORAGE_KEY,
    themeStorageKey = DEFAULT_THEME_STORAGE_KEY,
    disableTransitionOnChange = false,
    nonce,
    target,
    autoApply = true,
  } = options;

  const listeners = new Set<() => void>();
  let unsubs: Array<() => void> = [];
  let attached = false;
  let destroyed = false;

  const serverSnapshot: ThemeState<T> = {
    mode: defaultMode,
    resolvedMode: forcedMode ?? resolveMode(defaultMode, enableSystem, undefined, defaultMode),
    systemMode: undefined,
    forcedMode,
    theme: forcedTheme ?? defaultTheme,
    themes,
    forcedTheme,
  };

  function computeState(): ThemeState<T> {
    const storedMode = storage.get(modeStorageKey);
    const mode: ColorMode = isColorMode(storedMode) ? storedMode : defaultMode;
    const systemMode = enableSystem ? getSystemMode() : undefined;
    const resolvedMode = forcedMode ?? resolveMode(mode, enableSystem, systemMode, defaultMode);

    const storedTheme = storage.get(themeStorageKey);
    // Ignore a stored palette that is no longer offered, like `parseThemeCookies`.
    const isKnownTheme =
      storedTheme !== null && (themes.length === 0 || themes.includes(storedTheme as T));
    const theme = forcedTheme ?? (isKnownTheme ? (storedTheme as T) : defaultTheme);

    return {
      mode,
      resolvedMode,
      systemMode,
      forcedMode,
      theme,
      themes,
      forcedTheme,
    };
  }

  let snapshot: ThemeState<T> = computeState();

  function refreshSnapshot(): boolean {
    const next = computeState();
    if (
      next.mode === snapshot.mode &&
      next.resolvedMode === snapshot.resolvedMode &&
      next.systemMode === snapshot.systemMode &&
      next.theme === snapshot.theme
    ) {
      return false;
    }
    snapshot = next;
    return true;
  }

  function applyDom(useDisableTransitions: boolean): void {
    const restore = useDisableTransitions ? disableTransitions(nonce) : undefined;

    applyColorMode(snapshot.resolvedMode, {
      target,
      modeAttribute,
      modeValue,
      enableColorScheme,
      colorScheme:
        !forcedMode && snapshot.mode === SYSTEM_MODE && enableSystem
          ? "light dark"
          : snapshot.resolvedMode,
    });

    applyTheme(snapshot.theme, {
      target,
      themeAttribute,
      themeValue,
      themes,
    });

    restore?.();
  }

  function handleExternalChange(): void {
    if (destroyed) return;
    const changed = refreshSnapshot();
    if (!changed) return;

    if (autoApply) {
      applyDom(disableTransitionOnChange);
    }

    for (const listener of listeners) {
      listener();
    }
  }

  function attach(): void {
    if (attached || destroyed) return;
    attached = true;
    unsubs.push(storage.subscribe(modeStorageKey, handleExternalChange));
    unsubs.push(storage.subscribe(themeStorageKey, handleExternalChange));
    if (enableSystem) {
      unsubs.push(subscribeSystemMode(handleExternalChange));
    }
  }

  function detach(): void {
    if (!attached) return;
    attached = false;
    for (const unsub of unsubs) {
      unsub();
    }
    unsubs = [];
  }

  if (autoApply) {
    attach();
    applyDom(false);
  }

  return {
    getSnapshot(): ThemeState<T> {
      refreshSnapshot();
      return snapshot;
    },

    getServerSnapshot(): ThemeState<T> {
      return serverSnapshot;
    },

    subscribe(listener: () => void): () => void {
      if (destroyed) return () => {};
      listeners.add(listener);
      attach();

      return () => {
        listeners.delete(listener);
        if (!autoApply && listeners.size === 0) {
          detach();
        }
      };
    },

    setMode(modeOrUpdater: ColorMode | ((prev: ColorMode) => ColorMode)): void {
      const current = computeState().mode;
      const next = typeof modeOrUpdater === "function" ? modeOrUpdater(current) : modeOrUpdater;
      storage.set(modeStorageKey, next);
      // Ensure snapshot & DOM stay in sync even when no listeners are attached
      // or when using a custom storage adapter that does not synchronously emit.
      handleExternalChange();
    },

    setTheme(themeOrUpdater: T | ((prev: T) => T)): void {
      const current = computeState().theme;
      const next = typeof themeOrUpdater === "function" ? themeOrUpdater(current) : themeOrUpdater;
      storage.set(themeStorageKey, next);
      handleExternalChange();
    },

    apply(applyOptions?: { disableTransitions?: boolean }): void {
      refreshSnapshot();
      applyDom(applyOptions?.disableTransitions ?? disableTransitionOnChange);
    },

    destroy(): void {
      destroyed = true;
      detach();
      listeners.clear();
    },
  };
}
