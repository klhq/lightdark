<p align="center">
  <img src="https://raw.githubusercontent.com/klhq/theme/main/assets/logo.png" width="120" alt="@klhapp/theme logo" />
</p>

<h1 align="center">@klhapp/theme</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@klhapp/theme"><img src="https://img.shields.io/npm/v/@klhapp/theme?color=blue" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@klhapp/theme"><img src="https://img.shields.io/npm/dm/@klhapp/theme" alt="npm downloads" /></a>
  <a href="https://github.com/klhq/theme/actions/workflows/ci.yml"><img src="https://github.com/klhq/theme/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://klhq.github.io/theme/"><img src="https://img.shields.io/badge/demo-live-6366f1" alt="Live Demo" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/@klhapp/theme" alt="license" /></a>
</p>

Remembers whether a visitor wants light, dark, or their system setting, and which color palette they picked. Applies both to `<html>` before the first paint and keeps them in sync afterwards.

Works with plain JavaScript, React, Vue, Svelte, Solid, Preact, and Astro. No runtime dependencies. **[Try the live demo →](https://klhq.github.io/theme/)**

## The idea

"Light or dark?" and "which palette?" are separate questions, so this library stores them separately:

| | `mode` | `theme` |
| --- | --- | --- |
| Question | Light or dark? | Which palette? |
| Values | `"light"`, `"dark"`, `"system"` | Names you choose, such as `"rose"` |
| On `<html>` | `class="dark"` and `style="color-scheme: dark"` | `data-theme="rose"` |
| Required? | Always on | Optional |

With a single `theme` value, "rose, and follow my system" needs extra names like `rose-light` and `rose-dark`. With two, it is `mode: "system"` and `theme: "rose"`.

Your CSS decides what those attributes look like. The library only decides what they are.

## Do you need it?

| You want | Use |
| --- | --- |
| Pages that follow the system setting, with no toggle | CSS alone: `color-scheme: light dark` and [`light-dark()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark) |
| A light/dark toggle in a React app | This, or [`next-themes`](https://github.com/pacocoursey/next-themes) |
| Palettes that each work in light, dark, and system | This |
| The same behavior outside React, or across several frameworks | This |

## Quick start

```bash
npm install @klhapp/theme
```

**1. Write the CSS.** Each color gets a light and a dark value. Each palette overrides the colors it changes.

```css
:root {
  color-scheme: light dark;
  --surface: light-dark(#ffffff, #0b0f19);
  --accent: light-dark(#2563eb, #60a5fa);
}

[data-theme="rose"] {
  --accent: light-dark(#e11d48, #fb7185);
}
```

> **Using Vite 8?** Its default CSS target rewrites `light-dark()` in a way that breaks the toggle. [Set `build.cssTarget`](https://github.com/klhq/theme/blob/main/docs/styling.md#vite-8).

**2. Create one manager** for the page.

```ts
import { createThemeManager } from "@klhapp/theme";

const manager = createThemeManager({ themes: ["default", "rose"] as const });
// On a light device: <html class="light" data-theme="default" style="color-scheme: light dark">

manager.setMode("dark");
// <html class="dark" data-theme="default" style="color-scheme: dark">

manager.setTheme("rose");
// <html class="dark" data-theme="rose" style="color-scheme: dark">
```

Both choices are saved to `localStorage` and restored on the next visit.

**3. Prevent the flash.** Your bundle runs after the browser starts painting, so a returning visitor can briefly see the wrong colors. Generate a small script on your server or at build time and inline it in `<head>`, before your styles:

```ts
import { getThemeScript } from "@klhapp/theme/ssr";

const script = getThemeScript({ themes: ["default", "rose"] });
const tag = `<script>${script}</script>`;
```

### React

`ThemeProvider` replaces the manager. You still need the inline script from step 3:

```tsx
import { ThemeProvider, useTheme } from "@klhapp/theme/react";

// Keep this outside the component. A new array on each render rebuilds the manager.
const THEMES = ["default", "rose"] as const;

export function App() {
  return (
    <ThemeProvider themes={THEMES}>
      <Controls />
    </ThemeProvider>
  );
}

function Controls() {
  const { mode, setMode, theme, setTheme } = useTheme<(typeof THEMES)[number]>();

  return (
    <>
      <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
      <button type="button" onClick={() => setTheme(theme === "rose" ? "default" : "rose")}>
        {theme}
      </button>
    </>
  );
}
```

Client-only with Vite? [Add the script at build time](https://github.com/klhq/theme/blob/main/docs/first-paint.md#inline-script). Server-rendering? Use the `ThemeScript` component: see [Next.js App Router](https://github.com/klhq/theme/blob/main/docs/first-paint.md#nextjs-app-router).

## Before you ship

- **Replacing `next-themes` or `@klh-app/use-theme`?** Both store light/dark under the key `theme`, which this library uses for the palette. [Set the storage keys](https://github.com/klhq/theme/blob/main/docs/migrating.md), or visitors lose their saved choice.
- **Give the script and the manager the same options.** They run separately and cannot see each other's settings.
- **Create one manager per page.** Two managers with default storage do not notify each other within a tab.

## Documentation

| | |
| --- | --- |
| [How it works](https://github.com/klhq/theme/blob/main/docs/how-it-works.md) | The model behind the API. Read this if something surprises you. |
| [First paint and SSR](https://github.com/klhq/theme/blob/main/docs/first-paint.md) | Preventing the flash, cookies, Next.js, hydration, CSP |
| [Styling](https://github.com/klhq/theme/blob/main/docs/styling.md) | `light-dark()`, Tailwind, palettes, browser UI color, animated switches |
| [Frameworks](https://github.com/klhq/theme/blob/main/docs/frameworks.md) | React, Preact, Vue, Svelte, Solid, Astro |
| [API reference](https://github.com/klhq/theme/blob/main/docs/api.md) | Every entrypoint, option, and default |
| [Migrating](https://github.com/klhq/theme/blob/main/docs/migrating.md) | From `next-themes` or `@klh-app/use-theme` |

## Contributing

See [CONTRIBUTING.md](https://github.com/klhq/theme/blob/main/CONTRIBUTING.md).

## License

[MIT](./LICENSE)
