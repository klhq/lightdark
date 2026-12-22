import { MEDIA_QUERY } from "./constants.js";
import type { ResolvedMode } from "./types.js";

function getMediaQuery(): MediaQueryList | null {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return null;
  }
  return window.matchMedia(MEDIA_QUERY);
}

/**
 * Returns the current OS color scheme preference, or `undefined` in non-browser environments.
 */
export function getSystemMode(): ResolvedMode | undefined {
  const mql = getMediaQuery();
  if (!mql) return undefined;
  return mql.matches ? "dark" : "light";
}

/**
 * Subscribes to OS `prefers-color-scheme` changes.
 */
export function subscribeSystemMode(callback: () => void): () => void {
  const mql = getMediaQuery();
  if (!mql) return () => {};

  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}
