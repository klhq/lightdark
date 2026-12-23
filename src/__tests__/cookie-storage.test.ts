import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCookieStorageAdapter, parseThemeCookies } from "../core/cookie-storage.js";

function clearCookies() {
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (name) {
      document.cookie = `${name}=;path=/;max-age=0`;
    }
  }
}

describe("createCookieStorageAdapter", () => {
  beforeEach(() => {
    clearCookies();
  });

  afterEach(() => {
    clearCookies();
    vi.unstubAllGlobals();
  });

  it("reads and writes cookies per key", () => {
    const adapter = createCookieStorageAdapter();
    expect(adapter.get("color-mode")).toBeNull();

    adapter.set("color-mode", "dark");
    adapter.set("theme", "catppuccin");

    expect(adapter.get("color-mode")).toBe("dark");
    expect(adapter.get("theme")).toBe("catppuccin");
  });

  it("notifies only subscribers for the updated key", () => {
    const adapter = createCookieStorageAdapter();
    const modeCb = vi.fn();
    const themeCb = vi.fn();

    const u1 = adapter.subscribe("color-mode", modeCb);
    const u2 = adapter.subscribe("theme", themeCb);

    adapter.set("color-mode", "dark");
    expect(modeCb).toHaveBeenCalledTimes(1);
    expect(themeCb).toHaveBeenCalledTimes(0);

    u1();
    u2();
  });

  it("syncs across tabs via BroadcastChannel and closes when empty", () => {
    const listeners = new Set<(e: MessageEvent) => void>();
    const postMessage = vi.fn();
    const close = vi.fn();

    class MockBroadcastChannel {
      postMessage = postMessage;
      close = close;
      addEventListener(_type: string, cb: (e: MessageEvent) => void) {
        listeners.add(cb);
      }
      removeEventListener(_type: string, cb: (e: MessageEvent) => void) {
        listeners.delete(cb);
      }
    }

    vi.stubGlobal("BroadcastChannel", MockBroadcastChannel);

    const adapter = createCookieStorageAdapter({ channelName: "test-ch" });
    const modeCb = vi.fn();
    const themeCb = vi.fn();

    const u1 = adapter.subscribe("color-mode", modeCb);
    const u2 = adapter.subscribe("theme", themeCb);

    for (const cb of listeners) {
      cb({ data: { key: "color-mode", value: "dark" } } as MessageEvent);
    }
    expect(modeCb).toHaveBeenCalledTimes(1);
    expect(themeCb).toHaveBeenCalledTimes(0);

    u1();
    expect(close).not.toHaveBeenCalled();

    u2();
    expect(close).toHaveBeenCalledTimes(1);
  });
});

describe("parseThemeCookies", () => {
  it("returns defaults when cookie header is null, undefined, or empty", () => {
    expect(parseThemeCookies(null)).toEqual({
      mode: "system",
      resolvedMode: undefined,
      colorScheme: "light dark",
      theme: "",
    });
    expect(parseThemeCookies(undefined, { defaultMode: "dark", defaultTheme: "rose" })).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "rose",
    });
    expect(parseThemeCookies("", { themes: ["default", "rose"] as const })).toEqual({
      mode: "system",
      resolvedMode: undefined,
      colorScheme: "light dark",
      theme: "default",
    });
  });

  it("parses valid mode and theme cookies from a Cookie header", () => {
    expect(parseThemeCookies("session=abc; color-mode=dark; theme=ocean")).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "ocean",
    });

    expect(parseThemeCookies("color-mode=light; theme=rose")).toEqual({
      mode: "light",
      resolvedMode: "light",
      colorScheme: "light",
      theme: "rose",
    });

    expect(parseThemeCookies("color-mode=system; theme=rose")).toEqual({
      mode: "system",
      resolvedMode: undefined,
      colorScheme: "light dark",
      theme: "rose",
    });
  });

  it("supports custom storage keys", () => {
    const result = parseThemeCookies("app-mode=dark; app-palette=catppuccin", {
      modeStorageKey: "app-mode",
      themeStorageKey: "app-palette",
    });
    expect(result).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "catppuccin",
    });
  });

  it("validates mode and theme allowlist, falling back to defaults on invalid values", () => {
    const result = parseThemeCookies("color-mode=invalid; theme=unknown", {
      defaultMode: "light",
      themes: ["default", "rose", "ocean"] as const,
      defaultTheme: "rose",
    });
    expect(result).toEqual({
      mode: "light",
      resolvedMode: "light",
      colorScheme: "light",
      theme: "rose",
    });

    const validResult = parseThemeCookies("color-mode=dark; theme=ocean", {
      themes: ["default", "rose", "ocean"] as const,
    });
    expect(validResult).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "ocean",
    });
  });

  it("decodes URL-encoded cookie names/values and safely handles malformed percent-encoding", () => {
    expect(
      parseThemeCookies("my%20mode=dark; my%20theme=catppuccin%20mocha", {
        modeStorageKey: "my mode",
        themeStorageKey: "my theme",
      }),
    ).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "catppuccin mocha",
    });

    // Malformed percent-encoding should never throw on untrusted SSR headers
    expect(
      parseThemeCookies("color-mode=%E0%A4%A; theme=%E0%A4%A", {
        defaultMode: "light",
        defaultTheme: "default",
      }),
    ).toEqual({
      mode: "light",
      resolvedMode: "light",
      colorScheme: "light",
      theme: "default",
    });
  });

  it("handles values containing '=' and ignores unrelated or malformed pairs", () => {
    expect(parseThemeCookies("flag; token=a=b=c; color-mode=dark; theme=a=b")).toEqual({
      mode: "dark",
      resolvedMode: "dark",
      colorScheme: "dark",
      theme: "a=b",
    });
  });
});
