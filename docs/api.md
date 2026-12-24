# API reference

- [Entrypoints](#entrypoints)
- [`createThemeManager`](#createthememanager): [options](#options), [state](#state), [methods](#methods)
- [`getThemeScript`](#getthemescript)
- [`parseThemeCookies`](#parsethemecookies)
- [Storage](#storage)
- [React](#react), [Preact](#preact), [Vue](#vue), [Svelte](#svelte), [Solid](#solid), [Astro](#astro)
- [Browser UI color](#browser-ui-color), [View transitions](#view-transitions), [Low-level helpers](#low-level-helpers)

## Entrypoints

Import only what you use. The limits are for each entrypoint on its own, minified and compressed with Brotli, and CI enforces them.

| Import | Contents | Size limit |
| --- | --- | --- |
| `@klhapp/theme` | Manager, storage adapters, script, cookie parser, helpers | 2.5 kB |
| `@klhapp/theme/ssr` | `getThemeScript` and `parseThemeCookies`, with no code that needs a browser | 1.2 kB |
| `@klhapp/theme/react` | React adapter, marked `"use client"` | 2.5 kB |
| `@klhapp/theme/react/script` | `ThemeScript` only, usable in Server Components | 1 kB |
| `@klhapp/theme/preact` | Preact adapter | 2.5 kB |
| `@klhapp/theme/vue` | Vue adapter | 2.5 kB |
| `@klhapp/theme/svelte` | Svelte stores | 2.5 kB |
| `@klhapp/theme/solid` | Solid adapter | 2.5 kB |
| `@klhapp/theme/astro` | Script with Astro router support, cookie parser | 1.3 kB |
| `@klhapp/theme/meta` | `<meta name="theme-color">` helpers | 500 B |
| `@klhapp/theme/transition` | View transition helper | 600 B |
| `@klhapp/theme/tailwind` | CSS: Tailwind v4 `dark:` variant. Also available as `tailwind.css`. | – |

Framework packages are optional peer dependencies: React and React DOM 18+, Preact 10+, Vue 3.3+, Solid 1.8+. ESM and CommonJS builds are included. On the server, Node 20.19 or later is supported.

## `createThemeManager`

```ts
function createThemeManager<T extends string = string>(
  options?: ThemeManagerOptions<T>,
): ThemeManager<T>;
```

Reads storage, applies the result to the page, and listens for changes. Safe to call on the server, where it uses the defaults and touches nothing.

### Options

**What to apply**

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultMode` | `"light" \| "dark" \| "system"` | `"system"` | Used when nothing valid is stored. |
| `themes` | `readonly T[]` | `[]` | Palette names. If not empty, a stored palette that isn't listed is replaced by `defaultTheme`. [Details](./how-it-works.md#removed-palettes) |
| `defaultTheme` | `T` | First of `themes`, or `""` | Used when no listed palette is stored. |
| `forcedMode` | `"light" \| "dark"` | – | Applied instead of the visitor's choice. [Details](./how-it-works.md#forcing-a-value) |
| `forcedTheme` | `T` | – | Same, for the palette. |
| `enableSystem` | `boolean` | `true` | Follow the device in system mode. If `false`, system mode resolves to dark when `defaultMode` is `"dark"`, and to light otherwise. |

**Where to apply it**

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `modeAttribute` | `string \| string[]` | `"class"` | Attribute or attributes for `resolvedMode`. `"class"` adds to the class list. |
| `modeValue` | `{ light?: string; dark?: string }` | – | Value to write for each mode. `""` writes nothing. |
| `themeAttribute` | `string \| string[]` | `"data-theme"` | Attribute or attributes for the palette. |
| `themeValue` | `Record<string, string>` | – | Value to write for each palette. `""` writes nothing. |
| `enableColorScheme` | `boolean` | `true` | Set `color-scheme` as an inline style. |
| `target` | `HTMLElement` | `<html>` | Element to update. The inline script always uses `<html>`. |

**How to store and update**

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `storage` | `ThemeStorage` | `createLocalStorageAdapter()` | See [Storage](#storage). |
| `modeStorageKey` | `string` | `"color-mode"` | Key or cookie name for `mode`. |
| `themeStorageKey` | `string` | `"theme"` | Key or cookie name for the palette. |
| `disableTransitionOnChange` | `boolean` | `false` | Turn off CSS transitions during a change. |
| `nonce` | `string` | – | CSP nonce for the `<style>` tag that `disableTransitionOnChange` inserts. |
| `autoApply` | `boolean` | `true` | Update the page automatically. If `false`, call `apply()` yourself. The React and Preact providers manage this and do not accept it. |

### State

`getSnapshot()` and the framework adapters provide:

| Field | Type | Description |
| --- | --- | --- |
| `mode` | `"light" \| "dark" \| "system"` | The visitor's choice, even while a mode is forced. |
| `resolvedMode` | `"light" \| "dark"` | What is applied. |
| `systemMode` | `"light" \| "dark" \| undefined` | The device setting. `undefined` on the server or if `enableSystem` is `false`. |
| `theme` | `T` | The palette applied: the forced one if set, otherwise the visitor's. `""` if there is none. |
| `themes` | `readonly T[]` | The list you passed. |
| `forcedMode`, `forcedTheme` | | The forced values, if any. |

### Methods

| Method | Description |
| --- | --- |
| `setMode(value)` | Save and apply a mode. Also accepts a function of the previous `mode`. |
| `setTheme(value)` | Save and apply a palette. Also accepts a function of the previous `theme`, which is the forced palette if one is set. |
| `getSnapshot()` | Current state. Returns the same object until something changes. |
| `getServerSnapshot()` | State computed from the options alone, for server rendering. |
| `subscribe(listener)` | Call `listener` after each change. Returns an unsubscribe function. |
| `apply({ disableTransitions? })` | Write the current state to the page again, for example after other code changed `<html>`. |
| `destroy()` | Remove all listeners. The manager no longer updates the page or notifies subscribers when something changes. |

## `getThemeScript`

```ts
function getThemeScript(options?: ThemeScriptOptions): string;
```

Returns the source of a script that applies the saved choice before first paint. See [Inline script](./first-paint.md#inline-script). `<` is escaped in option values, so they cannot close the script tag.

`storage` is `"localStorage"` (the default) or `"cookie"`.

It also accepts these [manager options](#options), with the same defaults: `themes`, `defaultMode`, `defaultTheme`, `forcedMode`, `forcedTheme`, `enableSystem`, `enableColorScheme`, `modeAttribute`, `modeValue`, `themeAttribute`, `themeValue`, `modeStorageKey`, `themeStorageKey`.

## `parseThemeCookies`

```ts
function parseThemeCookies<T extends string = string>(
  cookieHeader: string | null | undefined,
  options?: ParseThemeCookiesOptions<T>,
): ParsedThemeCookies<T>;
```

Reads the visitor's choice from a `Cookie` request header. See [Cookies](./first-paint.md#cookies).

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `defaultMode` | `"light" \| "dark" \| "system"` | `"system"` | Used if the cookie is missing or invalid. |
| `themes` | `readonly T[]` | `[]` | If not empty, any other palette is replaced by `defaultTheme`. |
| `defaultTheme` | `T` | First of `themes`, or `""` | Used if the cookie is missing or not in `themes`. |
| `modeStorageKey` | `string` | `"color-mode"` | Cookie name for `mode`. |
| `themeStorageKey` | `string` | `"theme"` | Cookie name for the palette. |

| Result | Type | Description |
| --- | --- | --- |
| `mode` | `"light" \| "dark" \| "system"` | The visitor's choice. |
| `resolvedMode` | `"light" \| "dark" \| undefined` | `undefined` in system mode, which the server cannot resolve. |
| `colorScheme` | `"light" \| "dark" \| "light dark"` | Value for the `color-scheme` style. |
| `theme` | `T` | The palette. |

Without `themes`, `theme` can be any text the client sent. Your framework escapes it in an attribute, but escape it yourself if you build HTML from strings.

## Storage

### `createLocalStorageAdapter()`

The default. If the browser blocks `localStorage`, reads return nothing and writes are ignored, so choices are not kept.

### `createCookieStorageAdapter(options?)`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `path` | `string` | `"/"` | Cookie path. |
| `maxAge` | `number` | `31536000` | Lifetime in seconds. The default is one year. |
| `sameSite` | `"Strict" \| "Lax" \| "None"` | `"Lax"` | `SameSite` attribute. |
| `secure` | `boolean` | `false` | Send over HTTPS only. Required with `sameSite: "None"`. |
| `channelName` | `string` | `"klhapp-theme"` | `BroadcastChannel` used to sync tabs. |

### Custom storage

Implement `ThemeStorage`:

```ts
interface ThemeStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  subscribe(key: string, callback: () => void): () => void;
}
```

- `get` must be synchronous. For a remote source, keep a local copy and call the callbacks when it updates.
- `subscribe` reports changes made elsewhere, such as in another tab. The manager already handles its own writes. If there is nothing to report, return an empty function.
- `get` also runs on the server if you render there, so check for browser globals.
- The [inline script](./first-paint.md#inline-script) cannot read custom storage.

For example, to keep the choice for the current tab session only:

```ts
import { createThemeManager, type ThemeStorage } from "@klhapp/theme";

const sessionOnly: ThemeStorage = {
  get: (key) => (typeof window === "undefined" ? null : sessionStorage.getItem(key)),
  set: (key, value) => sessionStorage.setItem(key, value),
  subscribe: () => () => {},
};

const manager = createThemeManager({ storage: sessionOnly });
```

## React

From `@klhapp/theme/react`. See the [guide](./frameworks.md#react).

| Export | Description |
| --- | --- |
| `<ThemeProvider>` | Takes the [manager options](#options) as props, except `autoApply`. |
| `useTheme<T>()` | Returns the [state](#state), `setMode`, and `setTheme`. Throws outside a provider. |
| `useSystemMode()` | The device setting, or `undefined` on the server. Needs no provider. |
| `<ThemeScript>` | Renders the inline script in a server-rendered `<head>`. [Not for client-only apps](./first-paint.md#inline-script). Takes the [`getThemeScript` options](#getthemescript) and `nonce` as props. |

In Server Components, import `ThemeScript` from `@klhapp/theme/react/script`.

## Preact

From `@klhapp/theme/preact`. The same exports as [React](#react). See the [guide](./frameworks.md#preact).

## Vue

From `@klhapp/theme/vue`. See the [guide](./frameworks.md#vue).

| Export | Description |
| --- | --- |
| `createThemePlugin(options?)` | Plugin that provides the state to the whole app. |
| `provideTheme(options?)` | Provides the state to descendants of the current component, and returns it. |
| `useTheme<T>()` | Returns the [state](#state) as computed refs, with `setMode` and `setTheme`. Throws if nothing was provided. |
| `useSystemMode()` | Readonly ref with the device setting. |
| `THEME_INJECTION_KEY` | The injection key, for providing the state yourself in tests. |

## Svelte

From `@klhapp/theme/svelte`. See the [guide](./frameworks.md#svelte).

| Export | Description |
| --- | --- |
| `createThemeStore(options?)` | Readable store of the [state](#state), with the manager's [methods](#methods). |
| `systemMode` | Readable store of the device setting. |

## Solid

From `@klhapp/theme/solid`. See the [guide](./frameworks.md#solid).

| Export | Description |
| --- | --- |
| `<ThemeProvider>` | Takes the [manager options](#options) as props and reads them once. |
| `useTheme<T>()` | Returns the [state](#state) as accessors, with `setMode` and `setTheme`. Throws outside a provider. |
| `useSystemMode()` | Accessor with the device setting. |

## Astro

From `@klhapp/theme/astro`. See the [guide](./frameworks.md#astro).

| Export | Description |
| --- | --- |
| `getAstroThemeScript(options?)` | [`getThemeScript`](#getthemescript) that also runs after each `<ClientRouter />` navigation. Set `persistOnSwap: false` to turn that off. |
| `parseThemeCookies` | [As above](#parsethemecookies). |

## Browser UI color

From `@klhapp/theme/meta`. See the [guide](./styling.md#browser-ui-color).

| Export | Description |
| --- | --- |
| `syncThemeColor(manager, colors)` | Sets the color now and after each change. `colors` is `{ light?, dark? }` or a function of the [state](#state). Returns a function that stops syncing. |
| `applyThemeColor(color)` | Sets `<meta name="theme-color">` once, creating it if needed. An empty value removes it. |

Both ignore tags that have a `media` attribute.

## View transitions

From `@klhapp/theme/transition`. See the [guide](./styling.md#animated-switches).

`withThemeTransition(update, options?)` runs `update` in a view transition. It returns a promise that resolves when the animation ends, and rejects if `update` throws.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `"fade" \| "circle"` | `"fade"` | `"circle"` also needs [some CSS](./styling.md#animated-switches). |
| `origin` | `MouseEvent` or `{ x, y }` | Center of the viewport | Where the circle starts. |
| `duration` | `number` | `400` for circle, the browser's own for fade | Milliseconds. |
| `easing` | `string` | `"ease-in-out"` | CSS easing. Circle only. |
| `respectReducedMotion` | `boolean` | `true` | Skip the animation if the visitor prefers reduced motion. |

## Low-level helpers

From `@klhapp/theme`. The manager uses these internally, and most apps never need them.

| Export | Description |
| --- | --- |
| `getSystemMode()` | The device setting, or `undefined` on the server. |
| `subscribeSystemMode(callback)` | Call `callback` when the device setting changes. Returns an unsubscribe function. |
| `applyColorMode(resolvedMode, options)` | Write a mode to an element. |
| `applyTheme(theme, options)` | Write a palette to an element. |
| `disableTransitions(nonce?)` | Turn off CSS transitions. Returns a function that restores them. |
