import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getThemeScript } from "../core/script.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

function clearCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (name) {
      document.cookie = `${name}=;path=/;max-age=0`;
    }
  }
}

describe("getThemeScript", () => {
  let store: Record<string, string>;
  let media: ReturnType<typeof createMockMatchMedia>;

  beforeEach(() => {
    cleanupDOM();
    clearCookies();
    store = createMockLocalStorage();
    media = createMockMatchMedia(false);
  });

  afterEach(() => {
    cleanupDOM();
    clearCookies();
    vi.unstubAllGlobals();
  });

  it("applies default system mode + color-scheme from localStorage", () => {
    media.setDark(true);
    const script = getThemeScript();
    eval(script);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light dark");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("applies both stored mode and stored theme from localStorage", () => {
    store["color-mode"] = "dark";
    store.theme = "rose";

    const script = getThemeScript({
      modeAttribute: "class",
      themeAttribute: "data-theme",
    });
    eval(script);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
  });

  it("reads mode and theme from cookies when storage is 'cookie'", () => {
    document.cookie = "color-mode=dark;path=/";
    document.cookie = "theme=ocean;path=/";

    const script = getThemeScript({
      storage: "cookie",
      modeAttribute: "data-mode",
      themeAttribute: "data-theme",
    });
    eval(script);

    expect(document.documentElement.getAttribute("data-mode")).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("ocean");
  });

  it("respects modeValue with empty string (only adds .dark)", () => {
    store["color-mode"] = "light";

    const script = getThemeScript({
      modeAttribute: "class",
      modeValue: { light: "", dark: "dark" },
    });
    eval(script);

    expect(document.documentElement.className).toBe("");
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("escapes < characters to prevent XSS script breakout", () => {
    const script = getThemeScript({
      modeStorageKey: "</script><script>alert(1)</script>",
    });
    expect(script).not.toContain("</script>");
    expect(script).toContain("\\u003c/script>");
  });

  it("supports array attributes, themeValue mapping, and disabled system/color-scheme", () => {
    store["color-mode"] = "system";
    store.theme = "ocean";
    media.setDark(true);

    const script = getThemeScript({
      defaultMode: "light",
      enableSystem: false,
      enableColorScheme: false,
      modeAttribute: ["class", "data-mode"],
      themeAttribute: ["class", "data-theme"],
      themeValue: { ocean: "theme-ocean" },
    });
    eval(script);

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.getAttribute("data-mode")).toBe("light");
    expect(document.documentElement.style.colorScheme).toBe("");
    expect(document.documentElement.classList.contains("theme-ocean")).toBe(true);
    expect(document.documentElement.getAttribute("data-theme")).toBe("theme-ocean");
  });

  it("applies forcedMode and forcedTheme ignoring stored values", () => {
    store["color-mode"] = "light";
    store.theme = "default";

    const script = getThemeScript({
      forcedMode: "dark",
      forcedTheme: "rose",
    });
    eval(script);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
    expect(store["color-mode"]).toBe("light");
    expect(store.theme).toBe("default");
  });
});
