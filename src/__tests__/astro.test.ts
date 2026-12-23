import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAstroThemeScript } from "../astro/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

describe("@klhapp/theme/astro", () => {
  let store: Record<string, string>;

  beforeEach(() => {
    cleanupDOM();
    store = createMockLocalStorage();
    createMockMatchMedia(false);
    const win = window as unknown as Record<string, unknown>;
    delete win.__klhappThemeApply;
    delete win.__klhappThemeSwap;
  });

  afterEach(() => {
    cleanupDOM();
    const win = window as unknown as Record<string, unknown>;
    delete win.__klhappThemeApply;
    delete win.__klhappThemeSwap;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("applies immediately and re-applies on astro:after-swap", () => {
    store["color-mode"] = "dark";
    store.theme = "ocean";

    const script = getAstroThemeScript();
    eval(script);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("ocean");

    // Simulate Astro View Transition replacing <html>
    cleanupDOM();
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    document.dispatchEvent(new Event("astro:after-swap"));

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("ocean");
  });

  it("does not register duplicate listeners and updates active handler on navigation", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    store["color-mode"] = "light";

    eval(getAstroThemeScript());
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(addSpy).toHaveBeenCalledTimes(1);

    // Navigate to a page with forcedMode: "dark"
    cleanupDOM();
    eval(getAstroThemeScript({ forcedMode: "dark", forcedTheme: "rose" }));
    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");

    // Subsequent swap uses the latest handler
    cleanupDOM();
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
  });

  it("returns plain script without astro:after-swap when persistOnSwap is false", () => {
    const addSpy = vi.spyOn(document, "addEventListener");
    store["color-mode"] = "dark";

    const script = getAstroThemeScript({ persistOnSwap: false });
    expect(script).not.toContain("astro:after-swap");

    eval(script);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(addSpy).not.toHaveBeenCalled();

    cleanupDOM();
    document.dispatchEvent(new Event("astro:after-swap"));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
