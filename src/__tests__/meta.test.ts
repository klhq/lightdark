import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createThemeManager } from "../core/manager.js";
import { applyThemeColor, syncThemeColor } from "../meta/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

function clearThemeColorMeta() {
  for (const el of document.head.querySelectorAll('meta[name="theme-color"]')) {
    el.remove();
  }
}

describe("@klhapp/theme/meta", () => {
  let media: ReturnType<typeof createMockMatchMedia>;

  beforeEach(() => {
    cleanupDOM();
    clearThemeColorMeta();
    createMockLocalStorage();
    media = createMockMatchMedia(false);
  });

  afterEach(() => {
    cleanupDOM();
    clearThemeColorMeta();
    vi.unstubAllGlobals();
  });

  it("creates, updates, and removes <meta name='theme-color'> without touching media tags", () => {
    const mediaMeta = document.createElement("meta");
    mediaMeta.name = "theme-color";
    mediaMeta.setAttribute("media", "(prefers-color-scheme: dark)");
    mediaMeta.content = "#000000";
    document.head.appendChild(mediaMeta);

    applyThemeColor("#ffffff");
    const managed = document.head.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]:not([media])',
    );
    expect(managed?.content).toBe("#ffffff");
    expect(mediaMeta.content).toBe("#000000");

    applyThemeColor("#0b0f19");
    expect(document.head.querySelectorAll('meta[name="theme-color"]:not([media])')).toHaveLength(1);
    expect(managed?.content).toBe("#0b0f19");

    applyThemeColor(null);
    expect(document.head.querySelector('meta[name="theme-color"]:not([media])')).toBeNull();
    expect(document.head.querySelector('meta[name="theme-color"][media]')).toBe(mediaMeta);
  });

  it("syncs <meta name='theme-color'> using a { light, dark } color map", () => {
    const tm = createThemeManager();
    const unsub = syncThemeColor(tm, { light: "#ffffff", dark: "#0b0f19" });

    const getMeta = () =>
      document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');

    expect(getMeta()?.content).toBe("#ffffff");

    tm.setMode("dark");
    expect(getMeta()?.content).toBe("#0b0f19");

    tm.setMode("system");
    expect(getMeta()?.content).toBe("#ffffff");

    media.setDark(true);
    expect(getMeta()?.content).toBe("#0b0f19");

    unsub();
    tm.setMode("light");
    // Unsubscribed, so content stays at last synced value
    expect(getMeta()?.content).toBe("#0b0f19");

    tm.destroy();
  });

  it("syncs <meta name='theme-color'> using a custom resolver function for dual-axis themes", () => {
    const tm = createThemeManager({
      themes: ["default", "rose"] as const,
    });

    const unsub = syncThemeColor(tm, ({ resolvedMode, theme }) => {
      if (theme === "rose") return resolvedMode === "dark" ? "#4c0519" : "#fff1f2";
      return resolvedMode === "dark" ? "#0b0f19" : "#ffffff";
    });

    const getMeta = () =>
      document.head.querySelector<HTMLMetaElement>('meta[name="theme-color"]:not([media])');

    expect(getMeta()?.content).toBe("#ffffff");

    tm.setTheme("rose");
    expect(getMeta()?.content).toBe("#fff1f2");

    tm.setMode("dark");
    expect(getMeta()?.content).toBe("#4c0519");

    unsub();
    tm.destroy();
  });
});
