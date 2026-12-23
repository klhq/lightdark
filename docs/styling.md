# Styling

The library sets a class, a `color-scheme`, and a `data-theme` on `<html>`. This page covers how to use them in CSS.

## Light and dark

Define each color once, with both values:

```css
:root {
  color-scheme: light dark;
  --surface: light-dark(#ffffff, #0b0f19);
  --text: light-dark(#111827, #f9fafb);
  --accent: light-dark(#2563eb, #60a5fa);
}
```

`light-dark()` works in Chrome and Edge 123, Firefox 120, and Safari 17.5 or later. It accepts colors only. For anything else, or for older browsers, use the class:

```css
.dark .logo {
  filter: invert(1);
}
```

### Vite 8

By default, Vite 8 rewrites `light-dark()` for older browsers. The rewritten version reads `color-scheme` from your stylesheet, not from the inline style that this library sets, so switching modes has no effect on those colors. Tell Vite to leave the function alone:

```ts
// vite.config.ts
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
  },
});
```

If you must support older browsers, style with `.dark` instead.

## Palettes

Override only what the palette changes. `light-dark()` keeps working inside it:

```css
[data-theme="rose"] {
  --accent: light-dark(#e11d48, #fb7185);
}
```

Put your default palette in `:root`. Every palette then starts from a complete set of colors, and so do pages where JavaScript is off.

## Tailwind CSS v4

Tailwind's `dark:` variant follows the system setting by default. This import makes it follow the `.dark` class:

```css
@import "tailwindcss";
@import "@klhapp/theme/tailwind";
```

It expects the default class name. If you change `modeAttribute` or `modeValue.dark`, write your own [`@custom-variant`](https://tailwindcss.com/docs/dark-mode) instead.

## Changing the attributes

| Goal | Options |
| --- | --- |
| `data-mode="dark"` instead of a class | `modeAttribute: "data-mode"` |
| Both a class and an attribute | `modeAttribute: ["class", "data-mode"]` |
| `.dark` only, with no `.light` | `modeValue: { light: "", dark: "dark" }` |
| No `data-theme` for the default palette | `themeValue: { default: "" }` |
| Palette as a class | `themeAttribute: "class"` |

- Pass the same options to the [inline script](./first-paint.md#keep-the-options-the-same).
- With `themeAttribute: "class"`, list every palette in `themes`. That list is used to remove the previous class.

## Browser UI color

Mobile browsers can tint their toolbar from `<meta name="theme-color">`. Keep it in sync with the manager:

```ts
import { createThemeManager } from "@klhapp/theme";
import { syncThemeColor } from "@klhapp/theme/meta";

const manager = createThemeManager({ themes: ["default", "rose"] as const });

const stop = syncThemeColor(manager, { light: "#ffffff", dark: "#0b0f19" });
```

To take the palette into account, pass a function: `({ resolvedMode, theme }) => color`.

React, Preact, Vue, and Solid do not expose the manager. Call `applyThemeColor` when the state changes:

```tsx
import { applyThemeColor } from "@klhapp/theme/meta";
import { useTheme } from "@klhapp/theme/react";
import { useEffect } from "react";

export function ThemeColor() {
  const { resolvedMode } = useTheme();
  useEffect(() => {
    applyThemeColor(resolvedMode === "dark" ? "#0b0f19" : "#ffffff");
  }, [resolvedMode]);
  return null;
}
```

Don't combine this with `<meta name="theme-color" media="...">` tags. They are left untouched, and because browsers use the first matching tag, they can override the synced one.

## Switching without partial transitions

If elements have CSS transitions of different lengths, a switch looks uneven. Set `disableTransitionOnChange: true` to turn off transitions for the moment of the change.

## Animated switches

`withThemeTransition` runs a change inside a [view transition](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API). The change always happens. The animation is skipped if the browser lacks support or the visitor prefers reduced motion.

The default is the browser's cross-fade:

```ts
import { createThemeManager } from "@klhapp/theme";
import { withThemeTransition } from "@klhapp/theme/transition";

const manager = createThemeManager();

void withThemeTransition(() => manager.setMode("dark"));
```

`type: "circle"` reveals the new colors outward from a point, such as the click:

```ts
import { createThemeManager } from "@klhapp/theme";
import { withThemeTransition } from "@klhapp/theme/transition";

const manager = createThemeManager();
const button = document.querySelector<HTMLButtonElement>("#toggle");

button?.addEventListener("click", (event) => {
  const root = document.documentElement;
  root.dataset.vt = "circle";

  void withThemeTransition(() => manager.setMode("dark"), {
    type: "circle",
    origin: event,
  }).finally(() => {
    delete root.dataset.vt;
  });
});
```

The circle also needs CSS to turn off the browser's own cross-fade, which would otherwise play on top of it:

```css
:root[data-vt="circle"]::view-transition-old(root),
:root[data-vt="circle"]::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
```

The library does not set `data-vt`. The code above does, so that the rule applies only during a circle and leaves your other view transitions alone.
