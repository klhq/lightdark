import { act, render, renderHook, screen } from "@testing-library/react";
import { StrictMode, useEffect, useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider, ThemeScript, useSystemMode, useTheme } from "../react/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

function Consumer() {
  const { mode, resolvedMode, systemMode, setMode, theme, themes, setTheme } = useTheme<
    "default" | "rose" | "ocean"
  >();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolvedMode}</span>
      <span data-testid="system">{systemMode}</span>
      <span data-testid="theme">{theme}</span>
      <span data-testid="themes">{themes.join(",")}</span>
      <button type="button" onClick={() => setMode("dark")}>
        dark
      </button>
      <button type="button" onClick={() => setTheme("rose")}>
        rose
      </button>
    </div>
  );
}

function ForcedConsumer() {
  const { resolvedMode, forcedMode, theme, forcedTheme } = useTheme<"default" | "rose">();
  return (
    <div>
      <span data-testid="resolved">{resolvedMode}</span>
      <span data-testid="forced-mode">{forcedMode ?? ""}</span>
      <span data-testid="theme">{theme}</span>
      <span data-testid="forced-theme">{forcedTheme ?? ""}</span>
    </div>
  );
}

/** Records the class on `<html>` at the moment each kind of effect runs. */
function Chart({ seen }: { seen: string[] }) {
  const { resolvedMode } = useTheme();
  useLayoutEffect(() => {
    seen.push(`layout ${resolvedMode}:${document.documentElement.className}`);
  }, [resolvedMode, seen]);
  useEffect(() => {
    seen.push(`effect ${resolvedMode}:${document.documentElement.className}`);
  }, [resolvedMode, seen]);
  return null;
}

describe("@klhapp/theme/react", () => {
  let media: ReturnType<typeof createMockMatchMedia>;

  beforeEach(() => {
    cleanupDOM();
    createMockLocalStorage();
    media = createMockMatchMedia(false);
  });

  afterEach(() => {
    cleanupDOM();
    vi.unstubAllGlobals();
  });

  it("throws when useTheme is called outside ThemeProvider", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useTheme())).toThrow(
      "useTheme must be used within a ThemeProvider",
    );
    spy.mockRestore();
  });

  it("provides mode and theme axes and syncs to DOM", () => {
    render(
      <StrictMode>
        <ThemeProvider themes={["default", "rose", "ocean"] as const}>
          <Consumer />
        </ThemeProvider>
      </StrictMode>,
    );

    expect(screen.getByTestId("mode").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("light");
    expect(screen.getByTestId("system").textContent).toBe("light");
    expect(screen.getByTestId("theme").textContent).toBe("default");
    expect(screen.getByTestId("themes").textContent).toBe("default,rose,ocean");
    expect(document.documentElement.style.colorScheme).toBe("light dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("default");

    act(() => {
      screen.getByRole("button", { name: "dark" }).click();
    });

    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");

    act(() => {
      screen.getByText("rose").click();
    });

    expect(screen.getByTestId("theme").textContent).toBe("rose");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("useSystemMode reacts to OS preference changes", () => {
    const { result } = renderHook(() => useSystemMode());
    expect(result.current).toBe("light");

    act(() => {
      media.setDark(true);
    });
    expect(result.current).toBe("dark");
  });

  it("updates style.colorScheme when switching between system and explicit dark with dark OS", () => {
    media.setDark(true);
    render(
      <ThemeProvider>
        <Consumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("mode").textContent).toBe("system");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("light dark");

    act(() => {
      screen.getByRole("button", { name: "dark" }).click();
    });

    expect(screen.getByTestId("mode").textContent).toBe("dark");
    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(document.documentElement.style.colorScheme).toBe("dark");
  });

  it("exposes forcedMode and forcedTheme from useTheme and locks DOM", () => {
    render(
      <ThemeProvider themes={["default", "rose"] as const} forcedMode="dark" forcedTheme="rose">
        <ForcedConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("resolved").textContent).toBe("dark");
    expect(screen.getByTestId("forced-mode").textContent).toBe("dark");
    expect(screen.getByTestId("theme").textContent).toBe("rose");
    expect(screen.getByTestId("forced-theme").textContent).toBe("rose");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");
  });

  it("updates <html> before the effects of descendants run", () => {
    const seen: string[] = [];
    render(
      <ThemeProvider>
        <Consumer />
        <Chart seen={seen} />
      </ThemeProvider>,
    );
    expect(seen).toEqual(["layout light:light", "effect light:light"]);

    seen.length = 0;
    act(() => {
      screen.getByRole("button", { name: "dark" }).click();
    });
    expect(seen).toEqual(["layout dark:dark", "effect dark:dark"]);
  });

  it("ThemeScript renders inline script with optional nonce", () => {
    const { container } = render(
      <ThemeScript nonce="abc123" storage="cookie" defaultTheme="rose" />,
    );
    const script = container.querySelector("script");
    expect(script).not.toBeNull();
    expect(script?.getAttribute("nonce")).toBe("abc123");
    expect(script?.innerHTML).toContain("document.cookie");
    expect(script?.innerHTML).toContain('"rose"');
  });
});
