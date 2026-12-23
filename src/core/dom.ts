import { COLOR_MODES } from "./constants.js";
import type { ColorScheme, ResolvedMode } from "./types.js";

const disableTransitionStyle = "*, *::before, *::after { transition: none !important; }";

export function disableTransitions(nonce?: string): () => void {
  if (typeof document === "undefined") return () => {};

  const style = document.createElement("style");
  if (nonce) style.setAttribute("nonce", nonce);
  style.appendChild(document.createTextNode(disableTransitionStyle));
  document.head.appendChild(style);

  // Force a synchronous reflow so the disabled transitions take effect immediately.
  void document.documentElement.offsetHeight;

  return () => {
    // Re-enable transitions after a double-rAF so the browser has
    // painted with the new mode/theme before transitions come back.
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (style.parentNode) {
          style.parentNode.removeChild(style);
        }
      });
    });
  };
}

function resolveMappedValue(
  value: string,
  valueMap: Record<string, string | undefined> | undefined,
): string {
  if (valueMap && value in valueMap) {
    return valueMap[value] ?? "";
  }
  return value;
}

function applyAxis(
  target: HTMLElement,
  value: string,
  attribute: string | string[],
  valueMap: Record<string, string | undefined> | undefined,
  knownValues: readonly string[],
): void {
  const attrs = Array.isArray(attribute) ? attribute : [attribute];
  const mapped = resolveMappedValue(value, valueMap);

  for (const attr of attrs) {
    if (attr === "class") {
      for (const known of knownValues) {
        const cls = resolveMappedValue(known, valueMap);
        if (cls) {
          target.classList.remove(cls);
        }
      }
      if (mapped) {
        target.classList.add(mapped);
      }
    } else if (mapped) {
      target.setAttribute(attr, mapped);
    } else {
      target.removeAttribute(attr);
    }
  }
}

export interface ApplyDomOptions {
  target?: HTMLElement;
  modeAttribute: string | string[];
  modeValue?: Partial<Record<ResolvedMode, string>>;
  enableColorScheme: boolean;
  /** Explicit CSS color-scheme value to apply (defaults to resolvedMode). */
  colorScheme?: ColorScheme;
  themeAttribute: string | string[];
  themeValue?: Record<string, string>;
  themes: readonly string[];
}

export function applyColorMode(
  resolvedMode: ResolvedMode,
  options: Pick<
    ApplyDomOptions,
    "target" | "modeAttribute" | "modeValue" | "enableColorScheme" | "colorScheme"
  >,
): void {
  if (typeof document === "undefined") return;
  const el = options.target ?? document.documentElement;

  applyAxis(el, resolvedMode, options.modeAttribute, options.modeValue, COLOR_MODES);

  if (options.enableColorScheme) {
    el.style.colorScheme = options.colorScheme ?? resolvedMode;
  }
}

export function applyTheme(
  theme: string,
  options: Pick<ApplyDomOptions, "target" | "themeAttribute" | "themeValue" | "themes">,
): void {
  if (typeof document === "undefined") return;
  if (!theme && options.themes.length === 0) return;

  const el = options.target ?? document.documentElement;
  applyAxis(el, theme, options.themeAttribute, options.themeValue, options.themes);
}
