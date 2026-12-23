import type { ResolvedMode, ThemeManager, ThemeState } from "../core/types.js";

export type ThemeColorMap = Partial<Record<ResolvedMode, string>>;
export type ThemeColorResolver<T extends string = string> =
  ThemeColorMap | ((state: ThemeState<T>) => string | null | undefined);

const META_SELECTOR = 'meta[name="theme-color"]:not([media])';

/**
 * Sets or removes `<meta name="theme-color">` in `document.head`.
 * Ignores media-qualified `<meta name="theme-color" media="...">` tags.
 * SSR-safe: no-op when `document` is unavailable.
 */
export function applyThemeColor(color: string | null | undefined): void {
  if (typeof document === "undefined") return;

  let meta = document.head.querySelector<HTMLMetaElement>(META_SELECTOR);

  if (!color) {
    meta?.remove();
    return;
  }

  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = color;
}

/**
 * Synchronizes `<meta name="theme-color">` with a ThemeManager instance.
 * Accepts either a `{ light, dark }` color map or a resolver function `(state) => color`.
 * Returns an unsubscribe function.
 */
export function syncThemeColor<T extends string = string>(
  manager: Pick<ThemeManager<T>, "getSnapshot" | "subscribe">,
  resolveColor: ThemeColorResolver<T>,
): () => void {
  const update = () => {
    const state = manager.getSnapshot();
    const color =
      typeof resolveColor === "function" ? resolveColor(state) : resolveColor[state.resolvedMode];
    applyThemeColor(color);
  };

  update();
  return manager.subscribe(update);
}
