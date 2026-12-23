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

  it("uses ThemeContext.Provider when running on Solid 1.x", async () => {
    vi.resetModules();
    const LegacyProvider = vi.fn((p: { value: unknown; children: unknown }) => p.children);
    vi.doMock("solid-js", async (importOriginal) => {
      const actual = await importOriginal<typeof import("solid-js")>();
      return {
        ...actual,
        createContext: () => ({
          id: Symbol("solid1-ctx"),
          defaultValue: null,
          Provider: LegacyProvider,
        }),
        createComponent: (
          Comp: (p: Record<string, unknown>) => unknown,
          p: Record<string, unknown>,
        ) => Comp(p),
      };
    });

    try {
      const { ThemeProvider: Solid1ThemeProvider } = await import("../solid/index.js");
      let dispose!: () => void;
      createRoot((d) => {
        dispose = d;
        const result = Solid1ThemeProvider({
          themes: ["default", "rose"] as const,
          children: "ok" as never,
        });
        expect(result).toBe("ok");
      });

      expect(LegacyProvider).toHaveBeenCalledTimes(1);
      const passed = LegacyProvider.mock.calls[0]?.[0] as {
        value: Record<string, unknown>;
        children: unknown;
      };
      expect(passed.children).toBe("ok");
      expect(passed.value).toMatchObject({
        mode: expect.any(Function),
        setMode: expect.any(Function),
        theme: expect.any(Function),
        setTheme: expect.any(Function),
      });

      dispose();
      expect(media.listenerCount()).toBe(0);
    } finally {
      vi.doUnmock("solid-js");
      vi.resetModules();
    }
  });
});
