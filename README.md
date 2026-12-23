<p align="center">
  <img src="https://raw.githubusercontent.com/klhq/theme/main/assets/logo.png" width="120" alt="lightdark logo" />
</p>

<h1 align="center">@klhapp/theme</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/@klhapp/theme"><img src="https://img.shields.io/npm/v/@klhapp/theme?color=blue" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@klhapp/theme"><img src="https://img.shields.io/npm/dm/@klhapp/theme" alt="npm downloads" /></a>
  <a href="https://github.com/klhq/theme/actions/workflows/ci.yml"><img src="https://github.com/klhq/theme/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/npm/l/@klhapp/theme" alt="license" /></a>
</p>

Framework-agnostic color-scheme (`mode`) and palette (`theme`) manager with first-class React support. Zero runtime dependencies.

## Features

- **Framework-agnostic core** — vanilla TypeScript store (`@klhapp/theme`) with zero framework dependencies; works in plain JS, Astro, Vue, Svelte, Solid, or any web app
- **First-class React adapter** — `@klhapp/theme/react` built on `useSyncExternalStore` (React 18 & 19, `"use client"` scoped only to the React entrypoint)
- **Two orthogonal axes (`mode` + `theme`)** — `mode` (`light` | `dark` | `system`) always resolves to `"light" | "dark"` and drives CSS `color-scheme` / `light-dark()` / `.dark`, while `theme` (`default`, `rose`, `ocean`, ...) switches palettes independently
- **Zero overhead for simple dark mode** — omit `themes` and `data-theme` is never touched
- **FOUC prevention for localStorage & cookies** — `getThemeScript` (vanilla) and `<ThemeScript />` (React) apply mode, `color-scheme`, and theme before first paint
- **Cross-tab & OS sync** — reacts to `prefers-color-scheme`, `StorageEvent`, and `BroadcastChannel`
- **Pluggable storage** — built-in `localStorage` and `cookie` adapters, or bring your own `ThemeStorage`
- **SSR safe & tiny** — guarded DOM/window access and enforced bundle size limits in CI

## Install

```bash
pnpm add @klhapp/theme
```

React (`>= 18`) is an **optional** peer dependency — only needed if you import from `@klhapp/theme/react`.

## Quick start (Vanilla / Any Framework)

```ts
import { createThemeManager } from "@klhapp/theme";

const manager = createThemeManager({
  defaultMode: "system",
  themes: ["default", "rose", "ocean"] as const,
});

manager.setMode("dark");    // <html class="dark" style="color-scheme: dark">
manager.setTheme("rose");   // <html class="dark" data-theme="rose" style="color-scheme: dark">

const unsubscribe = manager.subscribe(() => {
  console.log(manager.getSnapshot());
});
```

## Quick start (React)

```tsx
import { ThemeProvider, useTheme } from "@klhapp/theme/react";

function App() {
  return (
    <ThemeProvider themes={["default", "rose", "ocean"] as const}>
      <ThemeControls />
    </ThemeProvider>
  );
}

function ThemeControls() {
  const { mode, resolvedMode, setMode, theme, themes, setTheme } = useTheme<
    "default" | "rose" | "ocean"
  >();

  return (
    <div>
      <button onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>
        Mode: {mode} ({resolvedMode})
      </button>
      {themes.map((t) => (
        <button key={t} onClick={() => setTheme(t)} aria-pressed={theme === t}>
          {t}
        </button>
      ))}
    </div>
  );
}
```

## Preventing FOUC

### Vanilla / Astro / HTML

```ts
import { getThemeScript } from "@klhapp/theme";

const inlineScript = getThemeScript({
  storage: "localStorage", // or "cookie"
  defaultMode: "system",
  defaultTheme: "default",
});
```

### React / Next.js App Router

```tsx
import { ThemeProvider, ThemeScript } from "@klhapp/theme/react";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

## Cookie Storage & SSR

```ts
import { createCookieStorageAdapter, createThemeManager } from "@klhapp/theme";

const manager = createThemeManager({
  storage: createCookieStorageAdapter({ sameSite: "Lax" }),
});
```

On the server, use `parseThemeCookies` to read the `Cookie` header and render the initial `<html>` attributes with zero flash:

```ts
import { parseThemeCookies } from "@klhapp/theme";

const { mode, resolvedMode, theme } = parseThemeCookies(request.headers.get("cookie"), {
  themes: ["default", "rose", "ocean"] as const,
});
// resolvedMode is "light" | "dark" | undefined (undefined when mode === "system")
```

## License

MIT
