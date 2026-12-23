# How it works

The API follows from three facts: a visitor's choice differs from its result, light/dark is separate from palette, and no single moment in a page load has all the information.

## Choice and result

A visitor who picks "system" has not picked light or dark. They have asked you to keep following their device. If you saved `"dark"` because the device was dark at that moment, the page would stay dark the next morning.

So the state keeps both:

- `mode` is the choice: `"light"`, `"dark"`, or `"system"`. This is what gets saved.
- `resolvedMode` is the result: `"light"` or `"dark"`. It is always computed, never saved.

Use `mode` to show which option is selected. Use `resolvedMode` when you need to know what is on screen, such as when picking a chart color.

## Two axes

`theme` is the palette name. It is independent of `mode`, so three palettes and three modes give nine combinations from six names.

If you don't need palettes, leave out `themes`. Nothing is written to `data-theme` unless a value is already stored under the palette key. That can happen if another library used the key `theme` on your site: see [Migrating](./migrating.md).

## Who knows what, and when

| Moment | Can read | Cannot read | Handled by |
| --- | --- | --- | --- |
| Server renders HTML | Cookies | `localStorage`, system setting | `parseThemeCookies` |
| Browser parses `<head>` | Cookies, `localStorage`, system setting | Your bundle, which has not run yet | `getThemeScript` |
| Your app is running | Everything, including later changes | | The manager |

Each row fills a gap the others leave, which is why there are three pieces:

- The **manager** handles changes, but starts too late to prevent a flash.
- The **inline script** runs before paint, but only once, and it cannot change what the server already rendered as text.
- **Cookies** let the server render the right choice, but the server still cannot see the system setting.

A client-only app needs the first two. [First paint and SSR](./first-paint.md) helps you decide whether you need the third.

## What gets written to `<html>`

With default options:

| `mode` | Device | `class` | `color-scheme` |
| --- | --- | --- | --- |
| `light` | any | `light` | `light` |
| `dark` | any | `dark` | `dark` |
| `system` | light | `light` | `light dark` |
| `system` | dark | `dark` | `light dark` |

[`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme) tells the browser how to draw its own parts, such as scrollbars, form controls, and the default background. It also selects the side of `light-dark()`. In system mode the value is `light dark`, which hands the decision to the browser, so those colors follow the device without JavaScript.

The class exists for CSS that needs a selector, including Tailwind's `dark:` variant.

The active palette is written to `data-theme`.

## Storage is the source of truth

Setting a value writes it to storage, and the manager then reads it back and updates the page. Changes from elsewhere take the same path:

| Change | `localStorage` | Cookie |
| --- | --- | --- |
| Same manager | Yes | Yes |
| Another tab | Yes, through the `storage` event | Yes, through `BroadcastChannel` |
| Another manager in the same tab | Only if both share one adapter instance | Yes, if both use the same `channelName` |
| Device switches between light and dark | Yes | Yes |

Create one manager per page. If you need more, create one adapter and pass it to each as `storage`.

## Forcing a value

`forcedMode` and `forcedTheme` override what is applied without changing what is saved. Use them for a page that only works in dark, for example.

While a value is forced:

- `resolvedMode` and `theme` report the forced value. `mode` still reports the visitor's own choice.
- `setMode` and `setTheme` still save. The page does not change, but the new choice takes effect once nothing is forced. Hide or disable your controls if that would be confusing.
- Pass the same forced value to the [inline script](./first-paint.md), or the visitor's own choice flashes first.

## Removed palettes

If you remove a palette that a visitor had selected, its name is still in their storage. The manager, the inline script, and `parseThemeCookies` each check the stored name against `themes` and use `defaultTheme` if it isn't listed. The stored name stays until the visitor picks another palette, so their choice returns if you bring the palette back.

Pass `themes` to all three. Without it, any stored name is accepted, and one that accepts an old name while another rejects it causes a flash.
