import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThemeStore, systemMode } from "../svelte/index.js";
import type { ThemeState } from "../core/types.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

describe("@klhapp/theme/svelte", () => {
  let media: ReturnType<typeof createMockMatchMedia>;

  beforeEach(() => {
    cleanupDOM();
    createMockLocalStorage();
    media = createMockMatchMedia(false);
  });

  afterEach(() => {
    cleanupDOM();
    vi.unstubAllGlobals();
  });

  it("emits immediately and updates subscribers on mode, theme, and OS changes", () => {
    const store = createThemeStore({
      themes: ["default", "rose", "ocean"] as const,
    });
    const values: ThemeState<"default" | "rose" | "ocean">[] = [];
    const unsub = store.subscribe((v) => values.push(v));

    expect(values).toHaveLength(1);
    expect(values[0]).toMatchObject({
      mode: "system",
      resolvedMode: "light",
      systemMode: "light",
      theme: "default",
    });

    media.setDark(true);
    expect(values.at(-1)?.resolvedMode).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("light dark");

    store.setMode("light");
    expect(values.at(-1)?.mode).toBe("light");
    expect(values.at(-1)?.resolvedMode).toBe("light");

    store.setTheme("rose");
    expect(values.at(-1)?.theme).toBe("rose");

    const countBeforeUnsub = values.length;
    unsub();
    store.setMode("dark");
    expect(values).toHaveLength(countBeforeUnsub);

    store.destroy();
    expect(media.listenerCount()).toBe(0);
  });

  it("systemMode readable store emits current OS mode and reacts to changes", () => {
    const values: Array<"light" | "dark" | undefined> = [];
    const unsub = systemMode.subscribe((v) => values.push(v));

    expect(values).toEqual(["light"]);

    media.setDark(true);
    expect(values).toEqual(["light", "dark"]);

    unsub();
    media.setDark(false);
    expect(values).toEqual(["light", "dark"]);
  });
});
