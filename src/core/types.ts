export type ColorMode = "light" | "dark" | "system";
export type ResolvedMode = "light" | "dark";
export type ColorScheme = "light" | "dark" | "light dark";

export interface ThemeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  subscribe(key: string, callback: () => void): () => void;
}

export interface ThemeState<T extends string = string> {
  /** User's selected color mode ('light' | 'dark' | 'system'). */
  mode: ColorMode;
  /** Resolved color mode actually applied to the DOM ('light' | 'dark'). */
  resolvedMode: ResolvedMode;
  /** Current OS color scheme preference ('light' | 'dark' | undefined on server). */
  systemMode: ResolvedMode | undefined;
  /** Forced color mode for the current page/tree, if set. */
  forcedMode: ResolvedMode | undefined;
  /** User's selected palette/theme (e.g. 'default', 'rose', 'ocean', or '' if unused). */
  theme: T;
  /** Available palette/theme names. */
  themes: readonly T[];
  /** Forced palette/theme for the current page/tree, if set. */
  forcedTheme: T | undefined;
}

export interface ThemeManagerOptions<T extends string = string> {
  /** Default color mode. @default 'system' */
  defaultMode?: ColorMode;
  /** Force a specific color mode without writing to storage. */
  forcedMode?: ResolvedMode;
  /** Enable OS prefers-color-scheme detection when mode is 'system'. @default true */
  enableSystem?: boolean;
  /** Set CSS `color-scheme` on target element to resolvedMode. @default true */
  enableColorScheme?: boolean;
  /** HTML attribute(s) for color mode. Use 'class' for classList. @default 'class' */
  modeAttribute?: string | string[];
  /** Optional mapping from resolvedMode ('light' | 'dark') to custom attribute/class values. */
  modeValue?: Partial<Record<ResolvedMode, string>>;
  /** Default palette/theme name. Defaults to `themes[0]` when `themes` is non-empty, otherwise `''`. */
  defaultTheme?: T;
  /** Force a specific palette/theme without writing to storage. */
  forcedTheme?: T;
  /** Available palette/theme names. When non-empty, unknown stored values fall back to `defaultTheme`. @default [] */
  themes?: readonly T[];
  /** HTML attribute(s) for palette/theme. @default 'data-theme' */
  themeAttribute?: string | string[];
  /** Optional mapping from theme names to custom attribute/class values. */
  themeValue?: Record<string, string>;
  /** Storage adapter for persisting mode and theme. @default createLocalStorageAdapter() */
  storage?: ThemeStorage;
  /** Storage key for color mode. @default 'color-mode' */
  modeStorageKey?: string;
  /** Storage key for palette/theme. @default 'theme' */
  themeStorageKey?: string;
  /** Temporarily disable CSS transitions during mode/theme changes. @default false */
  disableTransitionOnChange?: boolean;
  /** CSP nonce for the temporary transition-disabling <style> tag. */
  nonce?: string;
  /** Target element to apply attributes/classes/color-scheme to. @default document.documentElement */
  target?: HTMLElement;
  /** Automatically attach listeners and apply to DOM on creation. @default true */
  autoApply?: boolean;
}

export interface ThemeManager<T extends string = string> {
  /** Returns the current state snapshot (referentially stable between unchanged reads). */
  getSnapshot(): ThemeState<T>;
  /** Returns the SSR-safe initial state snapshot. */
  getServerSnapshot(): ThemeState<T>;
  /** Subscribe to state changes (storage, cross-tab, OS preference). Returns unsubscribe function. */
  subscribe(listener: () => void): () => void;
  /** Set color mode directly or via an updater function. */
  setMode(mode: ColorMode | ((prev: ColorMode) => ColorMode)): void;
  /** Set palette/theme directly or via an updater function. */
  setTheme(theme: T | ((prev: T) => T)): void;
  /** Apply the current resolvedMode and theme to the target DOM element. */
  apply(options?: { disableTransitions?: boolean }): void;
  /** Clean up all active storage and media query listeners. */
  destroy(): void;
}
