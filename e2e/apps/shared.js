import { withThemeTransition } from "@klhapp/theme/transition";

export const THEMES = ["default", "rose"];
export const host = document.getElementById("app");
export const label = (mode, resolvedMode, theme) => `${mode} ${resolvedMode} ${theme}`;
export const next = (resolvedMode) => (resolvedMode === "dark" ? "light" : "dark");

/** What an effect saw: the mode it was given, and the color on the page at that moment. */
window.seen = [];
export const record = (mode) => {
  window.seen.push([mode, getComputedStyle(document.body).backgroundColor]);
};

/** Lets the tests call the adapter directly. */
export const expose = (api) => {
  window.theme = { setMode: api.setMode, setTheme: api.setTheme };
};
window.withThemeTransition = withThemeTransition;
