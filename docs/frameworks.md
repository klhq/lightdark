# Frameworks

Each adapter wraps the same manager and takes [the same options](./api.md#options). What differs is how you read the state:

| | Set up with | Read `mode` as |
| --- | --- | --- |
| [React](#react), [Preact](#preact) | `<ThemeProvider>` | `mode` |
| [Vue](#vue) | `createThemePlugin()` or `provideTheme()` | `mode.value` in script, `mode` in templates |
| [Svelte](#svelte) | `createThemeStore()` | `$theme.mode` |
| [Solid](#solid) | `<ThemeProvider>` | `mode()` |
| [Astro](#astro) | Inline script and a manager | `manager.getSnapshot().mode` |

Every setup also needs the [inline script](./first-paint.md#inline-script) to avoid a flash. If you server-render outside React, read [Hydration](./first-paint.md#hydration) too.

## React

Requires React 18 or later. The [README](../README.md#react) has a complete example, and [First paint and SSR](./first-paint.md#nextjs-app-router) covers Next.js.

- **Keep option values stable.** `ThemeProvider` builds a new manager whenever an option changes identity. Define `themes`, `storage`, `modeValue`, `themeValue`, and array attributes outside the component.
- **Changing an option works.** You can set `forcedMode` per route on your root provider, for example.
- **Use one provider.** Nested providers all write to the same `<html>`.
- **`useTheme<T>()` is a type assertion.** It narrows `theme` for TypeScript and checks nothing at runtime.

`useSystemMode()` returns the device setting and works without a provider.

## Preact

Requires Preact 10 or later. Import from `@klhapp/theme/preact`. The API and the advice are the same as for React.

One difference: the first render always uses your defaults, even without server rendering. The saved choice replaces them before the browser paints.

```tsx
import { ThemeProvider, useTheme } from "@klhapp/theme/preact";

function Toggle() {
  const { resolvedMode, setMode } = useTheme();
  return (
    <button type="button" onClick={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>
      Toggle
    </button>
  );
}

export const App = () => (
  <ThemeProvider>
    <Toggle />
  </ThemeProvider>
);
```

## Vue

Requires Vue 3.3 or later.

```ts
import { createThemePlugin } from "@klhapp/theme/vue";
import { createApp } from "vue";
import App from "./App.vue";

createApp(App)
  .use(createThemePlugin({ themes: ["default", "rose"] as const }))
  .mount("#app");
```

```vue
<script setup lang="ts">
import { useTheme } from "@klhapp/theme/vue";

const { resolvedMode, setMode } = useTheme();
</script>

<template>
  <button type="button" @click="setMode(resolvedMode === 'dark' ? 'light' : 'dark')">
    {{ resolvedMode }}
  </button>
</template>
```

Without a plugin, call `provideTheme(options)` in a parent component. It returns the same object as `useTheme()`. Use that return value in the parent itself, because `useTheme()` only finds state provided by an ancestor.

Options are read once, so pass plain values, not refs.

## Svelte

The store follows Svelte's store contract, so it works in Svelte 4 and 5. Create it once in a module:

```ts
// theme.ts
import { createThemeStore } from "@klhapp/theme/svelte";

export const theme = createThemeStore({ themes: ["default", "rose"] as const });
```

```svelte
<script>
  import { theme } from "./theme";
</script>

<button onclick={() => theme.setMode($theme.resolvedMode === "dark" ? "light" : "dark")}>
  {$theme.resolvedMode}
</button>
```

In Svelte 4, write `on:click` instead of `onclick`. In Svelte 5 code outside components, such as `.svelte.ts` files, `$theme` is not available: use [`fromStore(theme).current`](https://svelte.dev/docs/svelte/svelte-store#fromStore).

`systemMode` is a separate store with the device setting.

## Solid

Requires Solid 1.8 or later.

```tsx
import { ThemeProvider, useTheme } from "@klhapp/theme/solid";

const THEMES = ["default", "rose"] as const;

function Toggle() {
  const { resolvedMode, setMode } = useTheme();
  return (
    <button type="button" onClick={() => setMode(resolvedMode() === "dark" ? "light" : "dark")}>
      {resolvedMode()}
    </button>
  );
}

export const App = () => (
  <ThemeProvider themes={THEMES}>
    <Toggle />
  </ThemeProvider>
);
```

State values are accessors, so call them. `ThemeProvider` reads its options once, when it is created, and later changes to its props have no effect. In development, Solid 2 logs `STRICT_READ_UNTRACKED` if you pass it a reactive value.

## Astro

Astro needs two pieces: a script that applies the saved choice, and a manager for your controls.

```astro
---
import { getAstroThemeScript } from "@klhapp/theme/astro";
---
<html lang="en">
  <head>
    <script is:inline set:html={getAstroThemeScript()} />
  </head>
  <body>
    <button type="button" data-theme-toggle>Toggle</button>
    <slot />

    <script>
      import { createThemeManager } from "@klhapp/theme";

      const manager = createThemeManager();

      document.addEventListener("click", (event) => {
        if (!(event.target as Element).closest("[data-theme-toggle]")) return;
        manager.setMode(manager.getSnapshot().resolvedMode === "dark" ? "light" : "dark");
      });
    </script>
  </body>
</html>
```

`<ClientRouter />` replaces the attributes on `<html>` at each navigation. `getAstroThemeScript` puts them back on `astro:after-swap`, before the new page is shown. If you don't use the router, `getThemeScript` is enough.

The click listener is on `document` because the router replaces the button but not the document.

For server-rendered pages, `@klhapp/theme/astro` also exports `parseThemeCookies`. See [Cookies](./first-paint.md#cookies).

## Anything else

Use the manager directly. `subscribe` and `getSnapshot` are all an adapter needs:

```ts
import { createThemeManager } from "@klhapp/theme";

const manager = createThemeManager();

function render() {
  const { mode, resolvedMode } = manager.getSnapshot();
  document.title = `${mode} (${resolvedMode})`;
}

render();
const unsubscribe = manager.subscribe(render);

// When the app is torn down:
unsubscribe();
manager.destroy();
```
