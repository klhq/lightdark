# First paint and SSR

A returning visitor chose dark. The browser paints your HTML, your bundle loads, and the page turns dark. That flash happens because the choice was applied after the first paint. The fix is to apply it earlier.

## Which setup do you need?

| Your app | Storage | Setup |
| --- | --- | --- |
| Client-only or static | `localStorage` | [Inline script](#inline-script) |
| Server-rendered, and a control that updates just after load is fine | `localStorage` | [Inline script](#inline-script) |
| Server-rendered, and the HTML itself must match the visitor's choice | Cookie | [Cookies](#cookies) and the inline script |

Start with `localStorage`. Cookies make the HTML differ per visitor, so shared caches can no longer serve one copy to everyone.

## Inline script

`getThemeScript()` returns JavaScript source as a string. Put it in an inline `<script>` in `<head>`, before your stylesheets. Don't add `defer`, `async`, or `type="module"`, because each of those delays it past the first paint.

```ts
import { getThemeScript } from "@klhapp/theme/ssr";

const tag = `<script>${getThemeScript()}</script>`;
```

For a Vite app without a server, add it at build time:

```ts
// vite.config.ts
import { getThemeScript } from "@klhapp/theme/ssr";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "theme-script",
      transformIndexHtml: () => [
        { tag: "script", children: getThemeScript(), injectTo: "head-prepend" },
      ],
    },
  ],
});
```

Astro has [its own variant](./frameworks.md#astro). React and Preact have a [`ThemeScript` component](./api.md#react) for apps that render `<head>` on the server. Don't use it in a client-only app: by the time your bundle renders it, the first paint is over, and React 19 logs an error and never runs it. Use the Vite plugin above instead.

### Keep the options the same

The script and the manager are configured separately. If you set any of these on one, set it on the other:

`themes` · `defaultMode` · `defaultTheme` · `forcedMode` · `forcedTheme` · `modeAttribute` · `modeValue` · `themeAttribute` · `themeValue` · `modeStorageKey` · `themeStorageKey` · `enableSystem` · `enableColorScheme`

`storage` differs between them. The manager takes an adapter object, while the script takes `"localStorage"` or `"cookie"`. The script cannot read a custom adapter.

### Keep a CSS fallback

The script does nothing if JavaScript is off or the browser blocks storage. Keep `color-scheme: light dark` on `:root` in your CSS, so that those visitors still get their system setting from `light-dark()`.

## Cookies

The server reads the cookie and renders matching attributes. It cannot know the system setting, so for visitors in system mode it leaves the class to the inline script.

`parseThemeCookies` takes the raw `Cookie` header:

```ts
import { parseThemeCookies } from "@klhapp/theme/ssr";

parseThemeCookies("color-mode=dark; theme=rose", { themes: ["default", "rose"] });
// { mode: "dark", resolvedMode: "dark", colorScheme: "dark", theme: "rose" }

parseThemeCookies(null, { themes: ["default", "rose"] });
// { mode: "system", resolvedMode: undefined, colorScheme: "light dark", theme: "default" }
```

In the browser, pass `createCookieStorageAdapter()` as `storage`, so the manager writes the cookie that the server reads.

### Next.js App Router

Create the storage adapter in a client component. It contains functions, and a Server Component cannot pass functions to a Client Component.

```tsx
// app/providers.tsx
"use client";

import { createCookieStorageAdapter } from "@klhapp/theme";
import { ThemeProvider, type ColorMode } from "@klhapp/theme/react";
import type { ReactNode } from "react";
import { THEMES, type Theme } from "./themes";

const storage = createCookieStorageAdapter();

export function Providers(props: { mode: ColorMode; theme: Theme; children: ReactNode }) {
  return (
    <ThemeProvider
      storage={storage}
      themes={THEMES}
      defaultMode={props.mode}
      defaultTheme={props.theme}
    >
      {props.children}
    </ThemeProvider>
  );
}
```

```ts
// app/themes.ts
export const THEMES = ["default", "rose"] as const;
export type Theme = (typeof THEMES)[number];
```

```tsx
// app/layout.tsx
import { ThemeScript } from "@klhapp/theme/react/script";
import { parseThemeCookies } from "@klhapp/theme/ssr";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Providers } from "./providers";
import { THEMES } from "./themes";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookie = (await headers()).get("cookie");
  const { mode, resolvedMode, colorScheme, theme } = parseThemeCookies(cookie, { themes: THEMES });

  return (
    <html
      lang="en"
      className={resolvedMode}
      data-theme={theme}
      style={{ colorScheme }}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript storage="cookie" themes={THEMES} defaultMode={mode} defaultTheme={theme} />
      </head>
      <body>
        <Providers mode={mode} theme={theme}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

- Passing the parsed values as `defaultMode` and `defaultTheme` makes the server render your components with the visitor's choice. The adapter itself reads nothing on the server.
- `suppressHydrationWarning` is needed because the script changes `<html>` before React hydrates. It covers that element's own attributes only, not your components.
- Import `ThemeScript` from `/react/script`. That entrypoint has no `"use client"`, so the component adds nothing to your client bundle.

To use `localStorage` instead, drop the cookie parsing, the attributes that depend on it, and the `storage` options. Keep `suppressHydrationWarning` and `<ThemeScript themes={THEMES} />`.

## Hydration

The script fixes the attributes on `<html>`. It does not fix text or attributes that your components rendered from `mode`, `resolvedMode`, or `theme`.

| Adapter | First render in the browser uses | Result |
| --- | --- | --- |
| React, Preact | The defaults, the same as the server | No mismatch. Updates to the real values right after hydration. |
| Vue, Svelte, Solid | The visitor's real values | Can differ from the server's HTML |

In Vue, Svelte, and Solid, render anything that depends on these values after mount, or use CSS to show the right version. Frameworks may not repair a mismatch: Vue, for example, corrects text but leaves attributes as the server wrote them.

With cookies, `mode` and `theme` match from the start in React and Preact. `resolvedMode` can still change after hydration for visitors in system mode, because the server assumes light for them. Prefer `mode` for controls that the server renders.

## Content Security Policy

If your policy blocks inline scripts, use a nonce:

```tsx
import { ThemeScript } from "@klhapp/theme/react/script";

export const Head = ({ nonce }: { nonce: string }) => <ThemeScript nonce={nonce} />;
```

The same options always produce the same script within a given version, so for static pages you can allow it by hash instead. Recompute the hash when you upgrade.

`disableTransitionOnChange` inserts a temporary `<style>` tag. If your policy also restricts styles, pass `nonce` to the manager or `ThemeProvider` too.

## Still flashing?

| Symptom | Likely cause |
| --- | --- |
| Wrong mode, then correct | The script is missing, deferred, or placed after content |
| Correct mode, wrong palette | `themes` or `defaultTheme` differs between the script and the manager |
| Saved choice ignored until the app loads | Storage type or keys differ between the script and the manager |
| Colors never change, but the class does | [`light-dark()` was rewritten by your build](./styling.md#vite-8) |
| Colors fade in on load | A CSS `transition` on colors. That is separate from this flash. |
