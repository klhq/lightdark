import { useSyncExternalStore } from "react";
import { getSystemMode, subscribeSystemMode } from "../core/system.js";
import type { ResolvedMode } from "../core/types.js";

function getServerSnapshot(): undefined {
  return undefined;
}

/**
 * Hook to detect the user's OS color scheme preference.
 * Uses `useSyncExternalStore` to subscribe to `matchMedia` changes.
 *
 * @returns 'dark' | 'light' | undefined (undefined on server)
 */
export function useSystemMode(): ResolvedMode | undefined {
  return useSyncExternalStore(subscribeSystemMode, getSystemMode, getServerSnapshot);
}
