import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { applyColorMode, applyTheme, disableTransitions } from "../core/dom.js";
import { cleanupDOM } from "./helpers.js";

describe("dom helpers", () => {
  beforeEach(() => {
    cleanupDOM();
  });

  afterEach(() => {
    cleanupDOM();
    vi.restoreAllMocks();
  });

  it("applies color mode as class and sets CSS color-scheme", () => {
    document.documentElement.classList.add("app-root");

    applyColorMode("dark", {
      modeAttribute: "class",
      enableColorScheme: true,
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("app-root")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    applyColorMode("light", {
      modeAttribute: "class",
      enableColorScheme: true,
    });

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("app-root")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("supports empty string in modeValue (e.g. only .dark class)", () => {
    const modeValue = { light: "", dark: "dark" };

    applyColorMode("dark", {
      modeAttribute: "class",
      modeValue,
      enableColorScheme: true,
    });
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    applyColorMode("light", {
      modeAttribute: "class",
      modeValue,
      enableColorScheme: true,
    });
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.className).toBe("");
    expect(document.documentElement.style.colorScheme).toBe("light");
  });

  it("applies color mode to custom data attribute and skips color-scheme when disabled", () => {
    applyColorMode("dark", {
      modeAttribute: ["class", "data-mode"],
      enableColorScheme: false,
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.getAttribute("data-mode")).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("");
  });

  it("skips theme DOM mutation when single-axis (empty theme and empty themes)", () => {
    applyTheme("", {
      themeAttribute: "data-theme",
      themes: [],
    });

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("applies palette theme independently of color mode", () => {
    applyColorMode("dark", {
      modeAttribute: "class",
      enableColorScheme: true,
    });
    applyTheme("rose", {
      themeAttribute: "data-theme",
      themes: ["default", "rose", "ocean"],
    });

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
  });

  it("supports custom target element", () => {
    const el = document.createElement("div");

    applyColorMode("dark", {
      target: el,
      modeAttribute: "data-mode",
      enableColorScheme: true,
    });
    applyTheme("ocean", {
      target: el,
      themeAttribute: "data-theme",
      themes: ["default", "ocean"],
    });

    expect(el.getAttribute("data-mode")).toBe("dark");
    expect(el.style.colorScheme).toBe("dark");
    expect(el.getAttribute("data-theme")).toBe("ocean");
    expect(document.documentElement.hasAttribute("data-mode")).toBe(false);
  });

  it("disableTransitions injects and removes style with optional nonce", () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    const restore = disableTransitions("test-nonce");
    const style = document.head.querySelector("style[nonce='test-nonce']");
    expect(style).not.toBeNull();

    restore();
    expect(rafCallbacks).toHaveLength(1);
    rafCallbacks[0](0);
    expect(rafCallbacks).toHaveLength(2);
    rafCallbacks[1](16);

    expect(document.head.querySelector("style[nonce='test-nonce']")).toBeNull();
  });

  it("removes data attribute when mapped value is empty string", () => {
    document.documentElement.setAttribute("data-theme", "rose");

    applyTheme("default", {
      themeAttribute: "data-theme",
      themeValue: { default: "", rose: "rose" },
      themes: ["default", "rose"],
    });

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });
});
