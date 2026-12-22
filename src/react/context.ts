import { createContext } from "react";
import type { ColorMode, ResolvedMode } from "../core/types.js";

export interface ThemeContextValue {
  mode: ColorMode;
  resolvedMode: ResolvedMode;
  systemMode: ResolvedMode | undefined;
  setMode: (mode: ColorMode | ((prev: ColorMode) => ColorMode)) => void;
  theme: string;
  themes: readonly string[];
  setTheme: (theme: string | ((prev: string) => string)) => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);
