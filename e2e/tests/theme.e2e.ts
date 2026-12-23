import { test as base, expect, type Page } from "@playwright/test";
import { FRAMEWORKS } from "../frameworks.mjs";

const LIGHT = "rgb(255, 255, 255)";
const DARK = "rgb(11, 15, 25)";

declare global {
  interface Window {
    seen: Array<[string, string]>;
    theme: { setMode(mode: string): void; setTheme(theme: string): void };
    withThemeTransition(update: () => void, options?: object): Promise<void>;
  }
}

/** Fails any test in which a page logs an error or throws. */
const test = base.extend<{ noErrors: undefined }>({
  noErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      context.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      context.on("weberror", (e) => errors.push(String(e.error())));
      await use(undefined);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

const applied = (page: Page) =>
  page.evaluate(() => {
    const { className, dataset, style } = document.documentElement;
    const background = getComputedStyle(document.body).backgroundColor;
    return [className, dataset.theme, style.colorScheme, background];
  });

const save = (page: Page, mode: string, theme = "default") =>
  page.addInitScript(
    ([m, t]) => {
      if (sessionStorage.getItem("seeded")) return;
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem("color-mode", m);
      localStorage.setItem("theme", t);
    },
    [mode, theme] as const,
  );

for (const { id, hydrates } of FRAMEWORKS) {
  test.describe(id, () => {
    const url = `/${id}.html`;

    test("applies the saved choice without the bundle", async ({ page }) => {
      await save(page, "dark", "rose");
      // An empty bundle leaves only the inline script, which is what the first paint shows.
      await page.route("**/*.js", (route) =>
        route.fulfill({ contentType: "text/javascript", body: "" }),
      );
      await page.goto(url);
      expect(await applied(page)).toEqual(["dark", "rose", "dark", DARK]);
    });

    test("switches, updates the control, and remembers", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(url);
      const button = page.getByRole("button");
      await expect(button).toHaveText("system light default");
      expect(await applied(page)).toEqual(["light", "default", "light dark", LIGHT]);

      await button.click();
      await expect(button).toHaveText("dark dark default");
      await expect(button).toHaveAttribute("title", "dark");
      expect(await applied(page)).toEqual(["dark", "default", "dark", DARK]);

      await page.evaluate(() => window.theme.setTheme("rose"));
      await expect(button).toHaveText("dark dark rose");

      await page.reload();
      await expect(button).toHaveText("dark dark rose");
      expect(await applied(page)).toEqual(["dark", "rose", "dark", DARK]);
    });

    test("effects read the new color", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(url);
      await expect.poll(() => page.evaluate(() => window.seen.at(-1))).toEqual(["light", LIGHT]);
      await page.evaluate(() => {
        window.seen.length = 0;
      });
      await page.getByRole("button").click();
      await expect.poll(() => page.evaluate(() => window.seen)).toEqual([["dark", DARK]]);
    });

    test("follows the device while in system mode", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(url);
      const button = page.getByRole("button");
      await expect(button).toHaveText("system light default");
      await page.emulateMedia({ colorScheme: "dark" });
      await expect(button).toHaveText("system dark default");
      expect(await applied(page)).toEqual(["dark", "default", "light dark", DARK]);
    });

    test("follows another tab", async ({ page, context }) => {
      await page.emulateMedia({ colorScheme: "light" });
      await page.goto(url);
      const other = await context.newPage();
      await other.goto(url);
      await expect(page.getByRole("button")).toHaveText(/default/);
      await other.evaluate(() => window.theme.setMode("dark"));
      await expect(page.getByRole("button")).toHaveText("dark dark default");
      expect(await applied(page)).toEqual(["dark", "default", "dark", DARK]);
    });

    test("runs a view transition from the old color to the new one", async ({ page }) => {
      await save(page, "dark");
      await page.goto(url);
      await expect(page.getByRole("button")).toHaveText("dark dark default");
      const result = await page.evaluate(async () => {
        const background = () => getComputedStyle(document.body).backgroundColor;
        const update = () => window.theme.setMode("light");
        const start = document.startViewTransition.bind(document);
        let captured = "";
        let transition!: ViewTransition;
        document.startViewTransition = (callback) => {
          transition = start(callback as () => void);
          transition.updateCallbackDone.then(() => {
            captured = background();
          });
          return transition;
        };
        await window.withThemeTransition(update);
        const ready = await transition.ready.then(() => "ran", String);
        return { ready, captured, after: background() };
      });
      // Every browser under test supports view transitions, so a skipped one is a failure.
      expect(result).toEqual({ ready: "ran", captured: LIGHT, after: LIGHT });
    });

    if (hydrates) {
      test("hydrates server HTML, then shows the saved choice", async ({ page }) => {
        await save(page, "dark", "rose");
        await page.goto(`/${id}.hydrate.html`);
        const button = page.getByRole("button");
        await expect(button).toHaveText("dark dark rose");
        await expect(button).toHaveAttribute("title", "dark");
        await expect(button).toHaveCount(1);
      });
    }
  });
}

test("cookie storage: saved, restored, and shared between tabs", async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/vanilla.cookie.html");
  const other = await context.newPage();
  await other.goto("/vanilla.cookie.html");
  await page.getByRole("button").click();
  await expect(other.getByRole("button")).toHaveText("dark dark default");
  expect((await context.cookies()).find((c) => c.name === "color-mode")?.value).toBe("dark");
  await page.reload();
  expect(await applied(page)).toEqual(["dark", "default", "dark", DARK]);
});

test("blocked storage: still works, without remembering", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await page.goto("/vanilla.html");
  expect((await applied(page))[3]).toBe(DARK);
  await expect(page.getByRole("button")).toHaveText("system dark default");
});

test("no view transition support: changes without an animation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    Object.defineProperty(Document.prototype, "startViewTransition", { value: undefined });
  });
  await page.goto("/vanilla.html");
  await page.evaluate(() => window.withThemeTransition(() => window.theme.setMode("dark")));
  expect((await applied(page))[3]).toBe(DARK);
});

test("reduced motion: changes without an animation", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/vanilla.html");
  const started = await page.evaluate(async () => {
    let count = 0;
    document.startViewTransition = (() => {
      count++;
    }) as never;
    await window.withThemeTransition(() => window.theme.setMode("dark"));
    return count;
  });
  expect(started).toBe(0);
  expect((await applied(page))[3]).toBe(DARK);
});

test("Astro: the router keeps the choice and the control", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/astro/");
  const state = async () => {
    const [mode, , scheme, background] = await applied(page);
    return [mode, scheme, background];
  };
  const toggle = page.getByRole("button", { name: "Toggle" });
  expect(await state()).toEqual(["light", "light dark", LIGHT]);
  await toggle.click();
  await expect.poll(state).toEqual(["dark", "dark", DARK]);

  await page.evaluate(() => {
    (window as unknown as { samePage: boolean }).samePage = true;
  });
  await page.getByRole("link", { name: "two" }).click();
  await expect(page.getByRole("heading")).toHaveText("two");
  expect(await page.evaluate(() => (window as unknown as { samePage?: boolean }).samePage)).toBe(
    true,
  );
  expect(await state()).toEqual(["dark", "dark", DARK]);

  // Exactly one toggle per click: the listener must not be added again.
  await toggle.click();
  await expect.poll(state).toEqual(["light", "light", LIGHT]);
});
