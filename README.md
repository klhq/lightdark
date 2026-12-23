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

<p align="center">
  <a href="https://klhq.github.io/theme/"><strong>Try the Live Demo →</strong></a>
</p>

Framework-agnostic color-scheme (`mode`) and palette (`theme`) manager for Vanilla JS, React, Vue, Svelte, Solid, Preact, and Astro. Zero runtime dependencies.

## Features

- **Framework-agnostic core**: vanilla TypeScript store (`@klhapp/theme`) with zero runtime dependencies and first-class adapters for React, Vue, Svelte, Solid, Preact, and Astro.
- **Two orthogonal axes (`mode` + `theme`)**: `mode` (`light` | `dark` | `system`) always resolves to `"light" | "dark"` and drives CSS `color-scheme` / `light-dark()` / `.dark`, while `theme` (`default`, `rose`, `ocean`, ...) switches palettes independently.
- **Zero overhead for simple dark mode**: omit `themes` and `data-theme` is never touched.
- **FOUC prevention & zero-flash SSR**: `getThemeScript` (`@klhapp/theme/ssr`), directive-free `<ThemeScript />` (`@klhapp/theme/react/script`, 0 bytes client JS in RSC), `getAstroThemeScript`, and `parseThemeCookies` apply mode, `color-scheme`, and theme before first paint.
- **Cross-tab & OS sync**: reacts to `prefers-color-scheme`, `StorageEvent`, and `BroadcastChannel`.
- **View Transitions & theme-color**: built-in `@klhapp/theme/transition` (`fade` / `circle` reveal) and `@klhapp/theme/meta` (`<meta name="theme-color">` sync).
- **Pluggable storage**: built-in `localStorage` and `cookie` adapters, or bring your own `ThemeStorage`.
- **SSR safe & tiny**: guarded DOM/window access and enforced brotli bundle size limits in CI.

## Why `@klhapp/theme`?

| Capability | `@klhapp/theme` | `next-themes` |
| --- | --- | --- |
| Frameworks | Vanilla, React, Vue, Svelte, Solid, Preact, Astro | React / Next.js only |
| Orthogonal `mode` (light/dark) × `theme` (palette) | Built-in | Single flat `theme` axis |
| Native CSS `color-scheme: light dark` in `system` mode | Built-in (works cleanly with `light-dark()`) | Sets `light` or `dark` |
| RSC-safe `<ThemeScript />` (0 bytes client JS) | `@klhapp/theme/react/script` | Client component |
| Server/Edge cookie parsing (`parseThemeCookies`) | `@klhapp/theme/ssr` (zero DOM code) | Not included |
| View Transitions (`fade` / `circle`) & `<meta name="theme-color">` | Built-in subpaths (`./transition`, `./meta`) | DIY |

## Install

```bash
pnpm add @klhapp/theme
# or: npm install @klhapp/theme
```

All framework peer dependencies (`react`, `react-dom`, `vue`, `solid-js`, `preact`) are **optional**. Install only what your app uses.

### Entrypoints

| Subpath | Size Limit (brotli) | Description |
| --- | --- | --- |
| `@klhapp/theme` | `< 2.5 kB` | Framework-agnostic core manager, storage adapters, DOM/system helpers, `getThemeScript`, `parseThemeCookies` |
| `@klhapp/theme/react` | `< 2.5 kB` | React 18 & 19 adapter (`ThemeProvider`, `useTheme`, `useSystemMode`, `ThemeScript`, `"use client"`) |
| `@klhapp/theme/react/script` | `< 1 kB` | Directive-free `<ThemeScript />` for React Server Components (0 bytes client JS) |
| `@klhapp/theme/vue` | `< 2.5 kB` | Vue 3 / Nuxt adapter (`createThemePlugin`, `provideTheme`, `useTheme`, `useSystemMode`) |
| `@klhapp/theme/svelte` | `< 2.5 kB` | Svelte 4 & 5 readable stores (`createThemeStore`, `systemMode`) |
| `@klhapp/theme/solid` | `< 2.5 kB` | SolidJS 1.8+ & 2.x adapter (`ThemeProvider`, `useTheme`, `useSystemMode`) |
| `@klhapp/theme/preact` | `< 2.5 kB` | Preact adapter (`ThemeProvider`, `useTheme`, `useSystemMode`, `ThemeScript`) |
| `@klhapp/theme/astro` | `< 1.3 kB` | Astro FOUC script with `astro:after-swap` View Transitions support (`getAstroThemeScript`) |
| `@klhapp/theme/ssr` | `< 1.2 kB` | Pure server/edge entrypoint (`parseThemeCookies`, `getThemeScript`, zero DOM code) |
| `@klhapp/theme/meta` | `< 500 B` | `<meta name="theme-color">` sync helper (`applyThemeColor`, `syncThemeColor`) |
| `@klhapp/theme/transition` | `< 600 B` | View Transitions API helper (`withThemeTransition` with `fade` and `circle` reveal) |
| `@klhapp/theme/tailwind` | CSS only | Tailwind CSS v4 `@custom-variant dark` rule (`@import "@klhapp/theme/tailwind";`) |

## Quick Start

### Vanilla / Any Framework

```ts
import { createThemeManager } from "@klhapp/theme";

const manager = createThemeManager({
  defaultMode: "system",
  themes: ["default", "rose", "ocean"] as const,
});

manager.setMode("dark");  // <html class="dark" style="color-scheme: dark">
manager.setTheme("rose"); // <html class="dark" data-theme="rose" style="color-scheme: dark">

const unsubscribe = manager.subscribe(() => {
  console.log(manager.getSnapshot());
});
```

### React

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

## Styling with CSS `light-dark()` & Tailwind v4

Because `@klhapp/theme` sets `style="color-scheme: light | dark"` and `.light` / `.dark` on `<html>` by default, you can combine native CSS `light-dark()`, Tailwind v4 class-based dark mode, and palette overrides cleanly:

```css
@import "tailwindcss";
@import "@klhapp/theme/tailwind";

:root {
  color-scheme: light dark;
  --surface: light-dark(#ffffff, #0b0f19);
  --foreground: light-dark(#111827, #f9fafb);
  --accent: light-dark(#2563eb, #60a5fa);
}

/* Palette axis: switches independently of light/dark mode */
[data-theme="rose"] {
  --accent: light-dark(#e11d48, #fb7185);
}

[data-theme="ocean"] {
  --accent: light-dark(#0284c7, #38bdf8);
}
```

> **Tip**: If you only want `.dark` added in dark mode (and no `.light` class in light mode), pass `modeValue={{ light: "", dark: "dark" }}` to both `ThemeProvider` / `createThemeManager` and `ThemeScript` / `getThemeScript`.

> **Vite 8 / LightningCSS note**: Vite 8's default `build.cssTarget` downgrades `light-dark()` to `var(--lightningcss-light, ...) var(--lightningcss-dark, ...)`, which breaks dynamic `document.documentElement.style.colorScheme` switching. Set `build.cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"]` in `vite.config.ts` to preserve native `light-dark()`.

## Preventing FOUC & SSR

### Client-side FOUC Script (localStorage or Cookie)

#### Vanilla / Astro / HTML

```ts
import { getThemeScript } from "@klhapp/theme";

const inlineScript = getThemeScript({
  storage: "localStorage", // or "cookie"
  defaultMode: "system",
  defaultTheme: "default",
});
```

#### React / Next.js App Router

```tsx
import { ThemeProvider } from "@klhapp/theme/react";
import { ThemeScript } from "@klhapp/theme/react/script";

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

> `@klhapp/theme/react/script` does not include `"use client"`, so `<ThemeScript />` stays a pure Server Component in React Server Components environments (0 bytes of client JS). `ThemeScript` is also re-exported from `@klhapp/theme/react` for convenience.

### Cookie Storage & Zero-Flash SSR

Pair `createCookieStorageAdapter` on the client with `parseThemeCookies` on the server so SSR renders the exact `<html>` attributes on the first byte:

```tsx
import { createCookieStorageAdapter, parseThemeCookies } from "@klhapp/theme";
import { ThemeProvider } from "@klhapp/theme/react";
import { ThemeScript } from "@klhapp/theme/react/script";

const THEMES = ["default", "rose", "ocean"] as const;

// Server component / route loader (Next.js, TanStack Start, Remix, Astro, etc.)
export function RootDocument({
  cookieHeader,
  children,
}: {
  cookieHeader: string | null;
  children: React.ReactNode;
}) {
  const { mode, resolvedMode, colorScheme, theme } = parseThemeCookies(cookieHeader, {
    themes: THEMES,
  });

  return (
    <html
      lang="en"
      className={resolvedMode}
      data-theme={theme || undefined}
      style={{ colorScheme }}
      suppressHydrationWarning
    >
      <head>
        {/* Still resolves OS preference before paint when mode === "system" */}
        <ThemeScript storage="cookie" defaultMode={mode} defaultTheme={theme} />
      </head>
      <body>
        <ThemeProvider
          defaultMode={mode}
          defaultTheme={theme}
          themes={THEMES}
          storage={createCookieStorageAdapter({ sameSite: "Lax" })}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

## API Reference

### Core (`@klhapp/theme`)

#### `createThemeManager<T>(options?)`

Creates a framework-agnostic theme and color-mode store.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultMode` | `"light" \| "dark" \| "system"` | `"system"` | Initial mode when nothing is stored. |
| `forcedMode` | `"light" \| "dark"` | `undefined` | Force a specific color mode for this page/tree without modifying storage. |
| `enableSystem` | `boolean` | `true` | Listen to OS `prefers-color-scheme` when `mode === "system"`. |
| `enableColorScheme` | `boolean` | `true` | Sync `element.style.colorScheme` (`"light dark"` when `mode === "system"` and `enableSystem` is `true`, otherwise `resolvedMode`). |
| `modeAttribute` | `string \| string[]` | `"class"` | Attribute(s) for `resolvedMode` (`"class"` uses `classList`). |
| `modeValue` | `Partial<Record<ResolvedMode, string>>` | `undefined` | Map `"light"` / `"dark"` to custom class or attribute values. |
| `themes` | `readonly T[]` | `[]` | Available palette names. Leave empty for single-axis dark mode. |
| `defaultTheme` | `T` | `themes[0] ?? ""` | Default palette when nothing is stored. |
| `forcedTheme` | `T` | `undefined` | Force a specific palette/theme for this page/tree without modifying storage. |
| `themeAttribute` | `string \| string[]` | `"data-theme"` | Attribute(s) for the active palette. |
| `themeValue` | `Record<string, string>` | `undefined` | Map palette names to custom class or attribute values. |
| `storage` | `ThemeStorage` | `createLocalStorageAdapter()` | Storage adapter (`localStorage`, `cookie`, or custom). |
| `modeStorageKey` | `string` | `"color-mode"` | Storage key for color mode. |
| `themeStorageKey` | `string` | `"theme"` | Storage key for palette/theme. |
| `disableTransitionOnChange` | `boolean` | `false` | Temporarily suppress CSS transitions during mode/theme switches. |
| `nonce` | `string` | `undefined` | CSP nonce for the temporary transition-disabling `<style>` tag. |
| `target` | `HTMLElement` | `document.documentElement` | Target DOM element for attributes and `color-scheme`. |
| `autoApply` | `boolean` | `true` | Automatically attach listeners and apply to DOM on creation. |

Returns a `ThemeManager<T>`:

- `getSnapshot(): ThemeState<T>` - Current state (`{ mode, resolvedMode, systemMode, forcedMode, theme, themes, forcedTheme }`), referentially stable between unchanged reads.
- `getServerSnapshot(): ThemeState<T>` - SSR-safe snapshot (`systemMode: undefined`).
- `subscribe(listener): () => void` - Subscribe to mode, theme, cross-tab, and OS preference changes.
- `setMode(mode | (prev) => mode)` - Update color mode and persist to storage.
- `setTheme(theme | (prev) => theme)` - Update palette/theme and persist to storage.
- `apply(options?)` - Manually apply current state to the target element.
- `destroy()` - Detach all storage and `matchMedia` listeners.

#### `getThemeScript(options?)`

Generates an inline IIFE string for FOUC prevention. Accepts `storage` (`"localStorage" | "cookie"`), `modeStorageKey`, `themeStorageKey`, `defaultMode`, `defaultTheme`, `modeAttribute`, `modeValue`, `themeAttribute`, `themeValue`, `enableSystem`, and `enableColorScheme`. All interpolated values escape `<` to prevent `</script>` breakout.

#### `createLocalStorageAdapter()` / `createCookieStorageAdapter(options?)`

Built-in `ThemeStorage` adapters.

`CookieStorageOptions`:

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `path` | `string` | `"/"` | Cookie path. |
| `maxAge` | `number` | `31536000` | Max age in seconds (1 year). |
| `sameSite` | `"Strict" \| "Lax" \| "None"` | `"Lax"` | `SameSite` attribute. |
| `secure` | `boolean` | `false` | Adds `Secure` flag (required when `sameSite: "None"`). |
| `channelName` | `string` | `"klhapp-theme"` | `BroadcastChannel` name for cross-tab sync. |

#### `parseThemeCookies<T>(cookieHeader, options?)`

Parses an HTTP `Cookie` header string on the server and returns `{ mode, resolvedMode, colorScheme, theme }`. `resolvedMode` is `"light" | "dark"` when `mode` is explicit or `undefined` when `mode === "system"`; `colorScheme` is `"light" | "dark" | "light dark"`, ready to pass directly to `<html style={{ colorScheme }}>`.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `modeStorageKey` | `string` | `"color-mode"` | Cookie name for color mode. |
| `themeStorageKey` | `string` | `"theme"` | Cookie name for palette/theme. |
| `defaultMode` | `ColorMode` | `"system"` | Fallback mode when cookie is missing or invalid. |
| `themes` | `readonly T[]` | `[]` | Optional allowlist; unknown cookie values fall back to `defaultTheme`. |
| `defaultTheme` | `T` | `themes[0] ?? ""` | Fallback palette when cookie is missing or invalid. |

#### Low-level Utilities

- `getSystemMode(): ResolvedMode | undefined` - Reads `prefers-color-scheme: dark` (`undefined` on server).
- `subscribeSystemMode(callback): () => void` - Subscribes to OS color scheme changes.
- `applyColorMode(resolvedMode, options)` / `applyTheme(theme, options)` / `disableTransitions(nonce?)` - Direct DOM helpers.

### React (`@klhapp/theme/react` & `@klhapp/theme/react/script`)

- `<ThemeProvider {...options}>{children}</ThemeProvider>` - Accepts all `ThemeManagerOptions` except `autoApply`.
- `useTheme<T>()` - Returns `{ mode, resolvedMode, systemMode, forcedMode, setMode, theme, themes, forcedTheme, setTheme }`. Throws if called outside `ThemeProvider`.
- `useSystemMode()` - Standalone hook returning `"light" | "dark" | undefined` (`undefined` during SSR).
- `<ThemeScript nonce? {...options} />` - Renders `<script dangerouslySetInnerHTML={{ __html: getThemeScript(options) }} />`. Available from `@klhapp/theme/react/script` (directive-free, RSC-safe) and re-exported from `@klhapp/theme/react`.

### Meta Theme Color (`@klhapp/theme/meta`)

Synchronize `<meta name="theme-color">` (mobile browser / PWA status bar) with `mode` and `theme`:

```ts
import { createThemeManager } from "@klhapp/theme";
import { syncThemeColor } from "@klhapp/theme/meta";

const manager = createThemeManager();

// Map by resolvedMode:
const unsub = syncThemeColor(manager, { light: "#ffffff", dark: "#0b0f19" });

// Or resolve dynamically from full dual-axis state:
// syncThemeColor(manager, ({ resolvedMode, theme }) => ...)
```

- `applyThemeColor(color)` - Sets or removes `<meta name="theme-color">` (leaves media-qualified `<meta name="theme-color" media="...">` tags untouched; SSR-safe).
- `syncThemeColor(manager, resolveColor)` - Applies immediately and subscribes to `manager` updates; returns an unsubscribe function.

### Tailwind v4 (`@klhapp/theme/tailwind`)

Import `@import "@klhapp/theme/tailwind";` (or `@klhapp/theme/tailwind.css`) after `@import "tailwindcss";` to bind Tailwind v4's `dark:` variant to `.dark`.

### Vue 3 / Nuxt (`@klhapp/theme/vue`)

```ts
import { createApp } from "vue";
import { createThemePlugin } from "@klhapp/theme/vue";
import App from "./App.vue";

createApp(App)
  .use(createThemePlugin({ themes: ["default", "rose", "ocean"] as const }))
  .mount("#app");
```

Inside a component, call `useTheme()`, or use `provideTheme()` instead of the plugin for subtree-scoped state. `useSystemMode()` returns a standalone readonly ref.

### Svelte 4 & 5 (`@klhapp/theme/svelte`)

```ts
import { createThemeStore, systemMode } from "@klhapp/theme/svelte";

export const theme = createThemeStore({
  themes: ["default", "rose", "ocean"] as const,
});
// In Svelte components: $theme.resolvedMode, theme.setMode("dark"), $systemMode
```

### SolidJS (`@klhapp/theme/solid`)

```tsx
import { ThemeProvider, useTheme } from "@klhapp/theme/solid";

function Controls() {
  const { mode, resolvedMode, setMode, theme, setTheme } = useTheme<"default" | "rose">();
  return <button onClick={() => setMode(resolvedMode() === "dark" ? "light" : "dark")}>{mode()}</button>;
}

// Wrap app root with <ThemeProvider themes={["default", "rose"]}>...</ThemeProvider>
```

> Note: `ThemeProvider` reads its options once on mount (standard Solid component semantics).

### Astro (`@klhapp/theme/astro`)

```astro
---
import { getAstroThemeScript } from "@klhapp/theme/astro";
const themeScript = getAstroThemeScript({ storage: "localStorage" });
---
<script is:inline set:html={themeScript} />
```

Automatically re-applies `mode`, `color-scheme`, and `theme` on `astro:after-swap` during `<ClientRouter />` View Transitions without registering duplicate listeners. Pass `persistOnSwap: false` to disable.

### Preact (`@klhapp/theme/preact`)

Same API as `@klhapp/theme/react` (`ThemeProvider`, `useTheme`, `useSystemMode`, `ThemeScript`), built on `preact` and `preact/hooks` for Preact, Deno Fresh, and Astro Islands.

### View Transitions (`@klhapp/theme/transition`)

Wrap any mode/theme update with `document.startViewTransition`, with automatic fallback for unsupported browsers, SSR, and `prefers-reduced-motion: reduce`:

```ts
import { withThemeTransition } from "@klhapp/theme/transition";

button.addEventListener("click", (event) => {
  void withThemeTransition(() => manager.setMode("dark"), {
    type: "circle", // or "fade" (default)
    origin: event,
  });
});
```

When using `type: "circle"`, disable the browser's default cross-fade so it does not overlap the circular reveal. If your app also uses `type: "fade"`, scope this rule with an attribute (e.g. `:root[data-vt="circle"]`) so `fade` keeps its native cross-fade:

```css
:root[data-vt="circle"]::view-transition-old(root),
:root[data-vt="circle"]::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
```

### Server / Edge (`@klhapp/theme/ssr`)

Lightweight server-only entrypoint exporting `parseThemeCookies` and `getThemeScript` with zero DOM/window/localStorage/matchMedia code (ideal for Hono, Cloudflare Workers, Deno, or non-bundling Node servers).

## Migrating from `@klh-app/use-theme` (v1) to `@klhapp/theme` (v2)

`@klh-app/use-theme` is deprecated and replaced by `@klhapp/theme`. v2 separates the framework-agnostic core from the React adapter and splits light/dark `mode` from palette `theme`.

1. **Swap the package and import paths**:

```diff
- pnpm remove @klh-app/use-theme
+ pnpm add @klhapp/theme
```

```diff
- import { ThemeProvider, ThemeScript, useTheme, useSystemTheme, createCookieStorageAdapter } from "@klh-app/use-theme";
+ import { createCookieStorageAdapter } from "@klhapp/theme";
+ import { ThemeProvider, ThemeScript, useTheme, useSystemMode } from "@klhapp/theme/react";
```

2. **Map renamed props and hook fields**:

| v1 (`@klh-app/use-theme`) | v2 (`@klhapp/theme`) | Notes |
| --- | --- | --- |
| `useSystemTheme()` | `useSystemMode()` | Same return type (`"light" \| "dark" \| undefined`). |
| `theme` / `resolvedTheme` / `setTheme` (for light/dark) | `mode` / `resolvedMode` / `setMode` | `mode` handles `"light" \| "dark" \| "system"`; `theme` is now reserved for optional palettes. |
| `systemTheme` | `systemMode` | Reflects OS `prefers-color-scheme`. |
| `defaultTheme` (for light/dark) | `defaultMode` | `defaultTheme` now sets the default palette name. |
| `storageKey` | `modeStorageKey` / `themeStorageKey` | Defaults to `"color-mode"` and `"theme"`. |
| `attribute` | `modeAttribute` / `themeAttribute` | Defaults to `"class"` and `"data-theme"`. |
| `value` | `modeValue` / `themeValue` | Separate value maps per axis. |

## License

MIT
