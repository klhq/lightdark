export interface FrameworkSnippet {
  id: string;
  label: string;
  subpath: string;
  code: string;
}

export const FRAMEWORK_SNIPPETS: readonly FrameworkSnippet[] = [
  {
    id: "react",
    label: "React",
    subpath: "@klhapp/theme/react",
    code: `import { ThemeProvider, useTheme } from "@klhapp/theme/react";
// Server-rendering? Put <ThemeScript> from "@klhapp/theme/react/script" in <head>.

const THEMES = ["default", "rose", "ocean"]; // outside the component: keep it stable

export function Root({ children }) {
  return (
    <ThemeProvider defaultMode="system" themes={THEMES}>
      {children}
    </ThemeProvider>
  );
}

function Toggle() {
  const { mode, resolvedMode, setMode, theme, setTheme } = useTheme();
  return <button onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>{mode}</button>;
}`,
  },
  {
    id: "vue",
    label: "Vue 3",
    subpath: "@klhapp/theme/vue",
    code: `import { createApp } from "vue";
import { createThemePlugin, useTheme } from "@klhapp/theme/vue";

createApp(App)
  .use(createThemePlugin({ themes: ["default", "rose", "ocean"] as const }))
  .mount("#app");

// Inside setup():
const { mode, resolvedMode, setMode, theme, setTheme } = useTheme();`,
  },
  {
    id: "svelte",
    label: "Svelte 4/5",
    subpath: "@klhapp/theme/svelte",
    code: `import { createThemeStore, systemMode } from "@klhapp/theme/svelte";

export const theme = createThemeStore({
  themes: ["default", "rose", "ocean"] as const,
});

// In Svelte components (zero runtime dependency):
// $theme.resolvedMode, theme.setMode("dark"), $systemMode`,
  },
  {
    id: "solid",
    label: "SolidJS",
    subpath: "@klhapp/theme/solid",
    code: `import { ThemeProvider, useTheme } from "@klhapp/theme/solid";

function Controls() {
  const { mode, resolvedMode, setMode } = useTheme<"default" | "rose">();
  return (
    <button onClick={() => setMode(resolvedMode() === "dark" ? "light" : "dark")}>
      {mode()}
    </button>
  );
}`,
  },
  {
    id: "preact",
    label: "Preact",
    subpath: "@klhapp/theme/preact",
    code: `import { ThemeProvider, useTheme } from "@klhapp/theme/preact";

function Controls() {
  const { mode, setMode, theme, setTheme } = useTheme();
  return <button onClick={() => setMode("dark")}>{mode} / {theme}</button>;
}`,
  },
  {
    id: "astro",
    label: "Astro",
    subpath: "@klhapp/theme/astro",
    code: `---
import { getAstroThemeScript } from "@klhapp/theme/astro";
const themeScript = getAstroThemeScript({ storage: "localStorage" });
---
<head>
  <script is:inline set:html={themeScript} />
</head>
<!-- Auto re-applies on astro:after-swap View Transitions -->`,
  },
  {
    id: "vanilla",
    label: "Vanilla",
    subpath: "@klhapp/theme",
    code: `import { createThemeManager } from "@klhapp/theme";
import { withThemeTransition } from "@klhapp/theme/transition";
import { syncThemeColor } from "@klhapp/theme/meta";

const manager = createThemeManager({
  defaultMode: "system",
  themes: ["default", "rose", "ocean"] as const,
});

syncThemeColor(manager, { light: "#ffffff", dark: "#0b0f19" });

button.addEventListener("click", (event) => {
  void withThemeTransition(() => manager.setMode("dark"), {
    type: "circle",
    origin: event,
  });
});`,
  },
];
