import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCookieStorageAdapter } from "../core/cookie-storage.js";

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
