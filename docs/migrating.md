# Migrating

`next-themes` and `@klh-app/use-theme` both use one `theme` value, stored under the key `theme`. This library splits it into `mode` and `theme`, and uses the key `theme` for the palette.

## Keep your visitors' choices

This applies to both libraries. Without it, someone who had chosen dark is treated as new for light/dark, and their stored `"dark"` is read as a palette name, which gives `<html data-theme="dark">`.

Read `mode` from the old key, and give the palette a new one:

```tsx
import { ThemeProvider } from "@klhapp/theme/react";
import { ThemeScript } from "@klhapp/theme/react/script";
import type { ReactNode } from "react";

const keys = { modeStorageKey: "theme", themeStorageKey: "palette" };

export const Head = () => <ThemeScript {...keys} />;

export const Providers = ({ children }: { children: ReactNode }) => (
  <ThemeProvider {...keys}>{children}</ThemeProvider>
);
```

If you used a different `storageKey`, use that as `modeStorageKey`. If you read cookies on the server, pass the same keys to `parseThemeCookies`.

Keep these settings for good. Going back to the default keys later causes the same problem.

A stored value other than `light`, `dark`, or `system`, such as a custom theme name, is ignored, and that visitor gets your defaults.

## Rename

Both libraries use nearly the same names, so one table covers them:

| Before | After | Note |
| --- | --- | --- |
| `theme`, `setTheme` | `mode`, `setMode` | For light, dark, and system |
| `resolvedTheme` | `resolvedMode` | |
| `systemTheme` | `systemMode` | |
| `defaultTheme` | `defaultMode` | |
| `forcedTheme` (`next-themes` only) | `forcedMode` | `"light"` or `"dark"` only |
| `storageKey` | `modeStorageKey` | [See above](#keep-your-visitors-choices) |
| `attribute` | `modeAttribute` | [Default changed](#update-your-css) |
| `value` | `modeValue` | |
| `themes={["light", "dark"]}` | Remove it | `themes` now lists palettes only |

`theme`, `setTheme`, `defaultTheme`, and `forcedTheme` still exist, but now refer to the palette. TypeScript cannot always catch a missed rename, because `setTheme("dark")` is valid when palette names are not typed. Search your code for each one.

## Update your CSS

Both libraries set `data-theme="dark"` by default. This one sets `class="dark"`. Either change your selectors:

```diff
- [data-theme="dark"] { --surface: #0b0f19; }
+ .dark { --surface: #0b0f19; }
```

or, if you don't use palettes, keep the old attribute with `modeAttribute="data-theme"`. Set it on both `ThemeProvider` and `ThemeScript`.

## Split combined themes

If you had themes like `rose-light` and `rose-dark`, merge each pair into one palette:

```diff
- [data-theme="rose-light"] { --accent: #e11d48; }
- [data-theme="rose-dark"] { --accent: #fb7185; }
+ [data-theme="rose"] { --accent: light-dark(#e11d48, #fb7185); }
```

## From `next-themes`

- Add `<ThemeScript />` to `<head>`. `next-themes` inserts its script for you, and this library does not.
- In React, you can remove `mounted` checks that only prevented hydration errors. The first render matches the server, then updates. Keep them if you don't want visitors to see that update.

## From `@klh-app/use-theme`

`@klh-app/use-theme` is deprecated in favor of this package.

```diff
- import { ThemeProvider, ThemeScript, useTheme, useSystemTheme, createCookieStorageAdapter } from "@klh-app/use-theme";
+ import { createCookieStorageAdapter } from "@klhapp/theme";
+ import { ThemeProvider, ThemeScript, useTheme, useSystemMode } from "@klhapp/theme/react";
```

- `useSystemTheme()` is now `useSystemMode()`.
- `createLocalStorageAdapter(key)` and `createCookieStorageAdapter({ key })` no longer take a key. Use `modeStorageKey`.
- Custom storage adapters now receive the key as the first argument of `get`, `set`, and `subscribe`. See [Custom storage](./api.md#custom-storage).
