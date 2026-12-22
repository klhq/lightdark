import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalStorageAdapter } from "../core/storage.js";
import { createMockLocalStorage } from "./helpers.js";

describe("createLocalStorageAdapter", () => {
  let store: Record<string, string>;

  beforeEach(() => {
    store = createMockLocalStorage();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("gets and sets values by key", () => {
    const adapter = createLocalStorageAdapter();
    expect(adapter.get("color-mode")).toBeNull();

    adapter.set("color-mode", "dark");
    adapter.set("theme", "rose");

    expect(adapter.get("color-mode")).toBe("dark");
    expect(adapter.get("theme")).toBe("rose");
    expect(store["color-mode"]).toBe("dark");
    expect(store.theme).toBe("rose");
  });

  it("notifies only subscribers for the updated key on same-tab set()", () => {
    const adapter = createLocalStorageAdapter();
    const modeListener = vi.fn();
    const themeListener = vi.fn();

    const unsubMode = adapter.subscribe("color-mode", modeListener);
    const unsubTheme = adapter.subscribe("theme", themeListener);

    adapter.set("color-mode", "dark");
    expect(modeListener).toHaveBeenCalledTimes(1);
    expect(themeListener).toHaveBeenCalledTimes(0);

    adapter.set("theme", "ocean");
    expect(modeListener).toHaveBeenCalledTimes(1);
    expect(themeListener).toHaveBeenCalledTimes(1);

    unsubMode();
    unsubTheme();

    adapter.set("color-mode", "light");
    expect(modeListener).toHaveBeenCalledTimes(1);
  });

  it("notifies subscribers on cross-tab StorageEvent for matching key or clear (null)", () => {
    const adapter = createLocalStorageAdapter();
    const modeListener = vi.fn();
    const unsub = adapter.subscribe("color-mode", modeListener);

    window.dispatchEvent(new StorageEvent("storage", { key: "other", newValue: "x" }));
    expect(modeListener).toHaveBeenCalledTimes(0);

    window.dispatchEvent(new StorageEvent("storage", { key: "color-mode", newValue: "dark" }));
    expect(modeListener).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new StorageEvent("storage", { key: null }));
    expect(modeListener).toHaveBeenCalledTimes(2);

    unsub();
  });

  it("handles localStorage throwing errors gracefully", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    });

    const adapter = createLocalStorageAdapter();
    const listener = vi.fn();
    adapter.subscribe("color-mode", listener);

    expect(adapter.get("color-mode")).toBeNull();
    expect(() => adapter.set("color-mode", "dark")).not.toThrow();
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
