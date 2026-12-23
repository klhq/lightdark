// @vitest-environment node

import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  applyColorMode,
  applyTheme,
  createCookieStorageAdapter,
  createLocalStorageAdapter,
  createThemeManager,
  disableTransitions,
  getSystemMode,
  parseThemeCookies,
  subscribeSystemMode,
} from "../index.js";
import { applyThemeColor } from "../meta/index.js";
import { ThemeProvider, ThemeScript, useSystemMode, useTheme } from "../react/index.js";
import {
  getThemeScript as getSsrThemeScript,
  parseThemeCookies as parseSsrThemeCookies,
} from "../ssr/index.js";
import { withThemeTransition } from "../transition/index.js";

function SsrConsumer() {
  const { mode, resolvedMode, systemMode, theme } = useTheme<"default" | "rose">();
  const sys = useSystemMode();
  return (
    <div
      data-mode={mode}
      data-resolved={resolvedMode}
      data-system={String(systemMode)}
      data-hook-system={String(sys)}
      data-theme={theme}
    />
  );
}

describe("SSR safety (Node environment without window/document)", () => {
  it("guards system preference helpers when window is undefined", () => {
    expect(typeof window).toBe("undefined");
    expect(getSystemMode()).toBeUndefined();
    const unsub = subscribeSystemMode(vi.fn());
    expect(() => unsub()).not.toThrow();
  });

  it("guards localStorage and cookie storage adapters on the server", () => {
    const ls = createLocalStorageAdapter();
    expect(ls.get("color-mode")).toBeNull();
    expect(() => ls.set("color-mode", "dark")).not.toThrow();
    const unsubLs = ls.subscribe("color-mode", vi.fn());
    expect(() => unsubLs()).not.toThrow();

    const cookie = createCookieStorageAdapter();
    expect(cookie.get("color-mode")).toBeNull();
    expect(() => cookie.set("color-mode", "dark")).not.toThrow();
    const unsubCookie = cookie.subscribe("color-mode", vi.fn());
    expect(() => unsubCookie()).not.toThrow();
  });

  it("guards DOM helpers when document is undefined", () => {
    expect(() =>
      applyColorMode("dark", { modeAttribute: "class", enableColorScheme: true }),
    ).not.toThrow();
    expect(() =>
      applyTheme("rose", { themeAttribute: "data-theme", themes: ["default", "rose"] }),
    ).not.toThrow();
    const restore = disableTransitions();
    expect(() => restore()).not.toThrow();
    expect(() => applyThemeColor("#0b0f19")).not.toThrow();
  });

  it("creates ThemeManager safely on the server and provides getServerSnapshot()", () => {
    const tm = createThemeManager({
      defaultMode: "dark",
      themes: ["default", "rose"] as const,
      defaultTheme: "rose",
    });

    expect(tm.getServerSnapshot()).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      systemMode: undefined,
      forcedMode: undefined,
      theme: "rose",
      themes: ["default", "rose"],
      forcedTheme: undefined,
    });
    expect(() => tm.setMode("light")).not.toThrow();
    expect(() => tm.setTheme("default")).not.toThrow();
    expect(() => tm.destroy()).not.toThrow();
  });

  it("renders ThemeProvider, useTheme, useSystemMode, and ThemeScript via renderToString", () => {
    const parsed = parseThemeCookies("color-mode=dark; theme=rose", {
      themes: ["default", "rose"] as const,
    });

    const html = renderToString(
      <>
        <ThemeScript storage="cookie" nonce="ssr-nonce" />
        <ThemeProvider
          defaultMode={parsed.mode}
          defaultTheme={parsed.theme}
          themes={["default", "rose"] as const}
          storage={createCookieStorageAdapter()}
        >
          <SsrConsumer />
        </ThemeProvider>
      </>,
    );

    expect(html).toContain('nonce="ssr-nonce"');
    expect(html).toContain('data-mode="dark"');
    expect(html).toContain('data-resolved="dark"');
    expect(html).toContain('data-system="undefined"');
    expect(html).toContain('data-hook-system="undefined"');
    expect(html).toContain('data-theme="rose"');
  });

  it("exports pure server helpers from @klhapp/theme/ssr in Node", () => {
    const parsed = parseSsrThemeCookies("color-mode=dark; theme=ocean", {
      themes: ["default", "ocean"] as const,
    });
    expect(parsed).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "ocean",
    });

    const script = getSsrThemeScript({ storage: "cookie", defaultMode: "system" });
    expect(script).toContain("document.cookie");
  });

  it("runs withThemeTransition callback directly in Node without document", async () => {
    const update = vi.fn();
    await withThemeTransition(update, { type: "circle" });
    expect(update).toHaveBeenCalledTimes(1);
  });
});
