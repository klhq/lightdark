import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, ThemeScript, useSystemMode, useTheme } from "../preact/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

function Consumer(props: {
  onApi: (api: ReturnType<typeof useTheme<"default" | "rose">>) => void;
}) {
  const api = useTheme<"default" | "rose">();
  props.onApi(api);
  return h("div", null, `${api.mode}:${api.resolvedMode}:${api.theme}`);
}

function Outside(props: { onError: (err: unknown) => void }) {
  try {
    // biome-ignore lint/correctness/useHookAtTopLevel: intentionally asserting throw outside provider
    useTheme();
  } catch (err) {
    props.onError(err);
  }
  return null;
}

function Sys(props: { onValue: (value: "light" | "dark" | undefined) => void }) {
  props.onValue(useSystemMode());
  return null;
}

describe("@klhapp/theme/preact", () => {
  let media: ReturnType<typeof createMockMatchMedia>;
  let container: HTMLDivElement;

  beforeEach(() => {
    cleanupDOM();
    createMockLocalStorage();
    media = createMockMatchMedia(false);
    container = document.createElement("div");
    document.body.appendChild(container);
  });

  afterEach(() => {
    act(() => {
      render(null, container);
    });
    container.remove();
    cleanupDOM();
    vi.unstubAllGlobals();
  });

  it("provides reactive theme state via ThemeProvider and useTheme and cleans up on unmount", () => {
    let api!: ReturnType<typeof useTheme<"default" | "rose">>;

    act(() => {
      render(
        h(
          ThemeProvider,
          { themes: ["default", "rose"] as const },
          h(Consumer, {
            onApi: (next) => {
              api = next;
            },
          }),
        ),
        container,
      );
    });

    expect(api.mode).toBe("system");
    expect(api.resolvedMode).toBe("light");
    expect(api.theme).toBe("default");
    expect(media.listenerCount()).toBe(1);

    act(() => {
      media.setDark(true);
    });
    expect(api.resolvedMode).toBe("dark");

    act(() => {
      api.setMode("light");
    });
    expect(api.mode).toBe("light");
    expect(api.resolvedMode).toBe("light");

    act(() => {
      api.setTheme("rose");
    });
    expect(api.theme).toBe("rose");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");

    act(() => {
      render(null, container);
    });
    expect(media.listenerCount()).toBe(0);
  });

  it("throws when useTheme is called outside ThemeProvider", () => {
    let thrown: unknown;
    act(() => {
      render(
        h(Outside, {
          onError: (err) => {
            thrown = err;
          },
        }),
        container,
      );
    });
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toBe("useTheme must be used within a ThemeProvider");
  });

  it("useSystemMode reacts to OS preference changes", () => {
    let current: "light" | "dark" | undefined;
    act(() => {
      render(
        h(Sys, {
          onValue: (value) => {
            current = value;
          },
        }),
        container,
      );
    });
    expect(current).toBe("light");

    act(() => {
      media.setDark(true);
    });
    expect(current).toBe("dark");
  });

  it("ThemeScript renders inline script with optional nonce", () => {
    act(() => {
      render(h(ThemeScript, { nonce: "preact-nonce", storage: "cookie" }), container);
    });
    const script = container.querySelector("script");
    expect(script).not.toBeNull();
    expect(script?.getAttribute("nonce")).toBe("preact-nonce");
    expect(script?.innerHTML).toContain("document.cookie");
  });
});
