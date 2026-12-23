import { createComponent, createRoot, flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, useSystemMode, useTheme } from "../solid/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

describe("@klhapp/theme/solid", () => {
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

  it("provides reactive accessors via ThemeProvider and useTheme and cleans up on dispose", () => {
    let api!: ReturnType<typeof useTheme<"default" | "rose">>;

    const dispose = createRoot((d) => {
      const el = createComponent(ThemeProvider, {
        themes: ["default", "rose"] as const,
        get children() {
          api = useTheme<"default" | "rose">();
          return null;
        },
      });
      if (typeof el === "function") {
        (el as () => unknown)();
      }
      return d;
    });

    expect(api.mode()).toBe("system");
    expect(api.resolvedMode()).toBe("light");
    expect(api.theme()).toBe("default");
    expect(media.listenerCount()).toBe(1);

    media.setDark(true);
    flush();
    expect(api.resolvedMode()).toBe("dark");

    api.setMode("light");
    flush();
    expect(api.mode()).toBe("light");
    expect(api.resolvedMode()).toBe("light");

    api.setTheme("rose");
    flush();
    expect(api.theme()).toBe("rose");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");

    dispose();
    expect(media.listenerCount()).toBe(0);
  });

  it("throws when useTheme is called outside ThemeProvider", () => {
    expect(() =>
      createRoot(() => {
        useTheme();
      }),
    ).toThrow("useTheme must be used within a ThemeProvider");
  });

  it("useSystemMode reacts to OS changes and cleans up on root dispose", () => {
    let sys!: ReturnType<typeof useSystemMode>;

    const dispose = createRoot((d) => {
      sys = useSystemMode();
      return d;
    });

    expect(sys()).toBe("light");
    expect(media.listenerCount()).toBe(1);

    media.setDark(true);
    flush();
    expect(sys()).toBe("dark");

    dispose();
    expect(media.listenerCount()).toBe(0);
  });
});
