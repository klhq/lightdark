import { vi } from "vitest";

export function createMockLocalStorage() {
  const store: Record<string, string> = {};

  const mock = {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
  };

  vi.stubGlobal("localStorage", mock);

  return store;
}

export function createMockMatchMedia(initialDark = false) {
  let matches = initialDark;
  const listeners = new Set<() => void>();

  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      get matches() {
        return query === "(prefers-color-scheme: dark)" ? matches : false;
      },
      media: query,
      addEventListener: vi.fn((_event: string, cb: () => void) => {
        listeners.add(cb);
      }),
      removeEventListener: vi.fn((_event: string, cb: () => void) => {
        listeners.delete(cb);
      }),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    })),
  );

  return {
    setDark(dark: boolean) {
      matches = dark;
      for (const cb of listeners) {
        cb();
      }
    },
    listenerCount() {
      return listeners.size;
    },
  };
}

export function cleanupDOM() {
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.removeAttribute("data-mode");
  document.documentElement.removeAttribute("data-color-mode");
  document.documentElement.className = "";
  document.documentElement.style.colorScheme = "";
}
