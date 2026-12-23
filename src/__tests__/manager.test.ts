import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThemeManager } from "../core/manager.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

describe("createThemeManager (vanilla core)", () => {
  let store: Record<string, string>;
  let media: ReturnType<typeof createMockMatchMedia>;

  beforeEach(() => {
    cleanupDOM();
    store = createMockLocalStorage();
    media = createMockMatchMedia(false);
  });

  afterEach(() => {
    cleanupDOM();
    vi.unstubAllGlobals();
  });

  it("defaults to system mode and resolves light/dark with OS preference", () => {
    media.setDark(true);
    const tm = createThemeManager();

    expect(tm.getSnapshot()).toEqual({
      mode: "system",
      resolvedMode: "dark",
      systemMode: "dark",
      forcedMode: undefined,
      theme: "",
      themes: [],
      forcedTheme: undefined,
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light dark");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);

    tm.destroy();
  });

  it("reacts to live OS prefers-color-scheme changes", () => {
    const tm = createThemeManager();
    const listener = vi.fn();
    tm.subscribe(listener);

    expect(tm.getSnapshot().resolvedMode).toBe("light");

    media.setDark(true);
    expect(tm.getSnapshot().resolvedMode).toBe("dark");
    expect(tm.getSnapshot().systemMode).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light dark");
    expect(listener).toHaveBeenCalledTimes(1);

    tm.destroy();
  });

  it("manages mode and theme as independent orthogonal axes", () => {
    const tm = createThemeManager({
      themes: ["default", "rose", "ocean"] as const,
      defaultMode: "system",
    });

    expect(tm.getSnapshot().theme).toBe("default");
    expect(document.documentElement.getAttribute("data-theme")).toBe("default");
    expect(document.documentElement.style.colorScheme).toBe("light dark");

    // Change palette while keeping mode = "system"
    tm.setTheme("rose");
    expect(tm.getSnapshot().theme).toBe("rose");
    expect(tm.getSnapshot().mode).toBe("system");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
    expect(store.theme).toBe("rose");

    // OS switches to dark → rose stays active, .dark class applied, color-scheme stays "light dark"
    media.setDark(true);
    expect(tm.getSnapshot().theme).toBe("rose");
    expect(tm.getSnapshot().resolvedMode).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light dark");

    // Explicit mode toggle via updater fn
    tm.setMode((prev) => (prev === "light" ? "dark" : "light"));
    expect(tm.getSnapshot().mode).toBe("light");
    expect(tm.getSnapshot().resolvedMode).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");

    tm.destroy();
  });

  it("returns referentially stable snapshots when unchanged", () => {
    const tm = createThemeManager();
    const s1 = tm.getSnapshot();
    const s2 = tm.getSnapshot();
    expect(s1).toBe(s2);

    tm.setMode("dark");
    const s3 = tm.getSnapshot();
    expect(s3).not.toBe(s1);
    expect(tm.getSnapshot()).toBe(s3);

    tm.destroy();
  });

  it("cleans up all listeners on destroy()", () => {
    const tm = createThemeManager();
    expect(media.listenerCount()).toBe(1);

    tm.destroy();
    expect(media.listenerCount()).toBe(0);
  });

  it("falls back to defaultMode when stored value is invalid", () => {
    store["color-mode"] = "invalid-mode";
    const tm = createThemeManager({ defaultMode: "dark" });

    expect(tm.getSnapshot().mode).toBe("dark");
    expect(tm.getSnapshot().resolvedMode).toBe("dark");

    tm.destroy();
  });

  it("falls back to defaultTheme when the stored palette is not in themes", () => {
    store.theme = "removed";
    const tm = createThemeManager({ themes: ["default", "rose"], defaultTheme: "rose" });

    expect(tm.getSnapshot().theme).toBe("rose");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
    expect(store.theme).toBe("removed");

    tm.destroy();
  });

  it("accepts any stored palette when themes is not provided", () => {
    store.theme = "anything";
    const tm = createThemeManager();
    expect(tm.getSnapshot().theme).toBe("anything");
    tm.destroy();
  });

  it("ignores OS preference when enableSystem is false", () => {
    media.setDark(true);
    const tm = createThemeManager({
      defaultMode: "light",
      enableSystem: false,
    });

    tm.setMode("system");
    expect(tm.getSnapshot().resolvedMode).toBe("light");
    expect(tm.getSnapshot().systemMode).toBeUndefined();
    expect(document.documentElement.style.colorScheme).toBe("light");
    expect(media.listenerCount()).toBe(0);

    tm.destroy();
  });

  it("defers attachment and detaches cleanly when autoApply is false", () => {
    const tm = createThemeManager({
      autoApply: false,
      themes: ["default", "rose"] as const,
    });

    expect(document.documentElement.className).toBe("");
    expect(media.listenerCount()).toBe(0);

    const listener = vi.fn();
    const unsub = tm.subscribe(listener);
    expect(media.listenerCount()).toBe(1);

    tm.setTheme((prev) => (prev === "default" ? "rose" : "default"));
    expect(tm.getSnapshot().theme).toBe("rose");
    expect(listener).toHaveBeenCalledTimes(1);

    unsub();
    expect(media.listenerCount()).toBe(0);
    tm.destroy();
  });

  it("enforces forcedMode and forcedTheme on DOM and snapshot without overwriting storage", () => {
    store["color-mode"] = "light";
    store.theme = "default";

    const tm = createThemeManager({
      themes: ["default", "rose", "ocean"] as const,
      forcedMode: "dark",
      forcedTheme: "ocean",
    });

    expect(tm.getSnapshot()).toEqual({
      mode: "light",
      resolvedMode: "dark",
      systemMode: "light",
      forcedMode: "dark",
      theme: "ocean",
      themes: ["default", "rose", "ocean"],
      forcedTheme: "ocean",
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("ocean");
    // Storage stays untouched
    expect(store["color-mode"]).toBe("light");
    expect(store.theme).toBe("default");

    // Switching mode/theme still keeps DOM locked to forced values
    tm.setMode("system");
    tm.setTheme("rose");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("ocean");

    tm.destroy();
  });
});
