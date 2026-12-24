import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withThemeTransition } from "../transition/index.js";

function mockReducedMotion(matches: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches,
      media: "(prefers-reduced-motion: reduce)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

describe("@klhapp/theme/transition", () => {
  beforeEach(() => {
    mockReducedMotion(false);
  });

  afterEach(() => {
    delete (document as Document & { startViewTransition?: unknown }).startViewTransition;
    delete (document.documentElement as HTMLElement & { animate?: unknown }).animate;
    delete (document as Document & { getAnimations?: unknown }).getAnimations;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("falls back directly to update() when startViewTransition is unavailable", async () => {
    const update = vi.fn();
    await withThemeTransition(update);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("skips view transition when prefers-reduced-motion matches unless disabled", async () => {
    mockReducedMotion(true);
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    (document as Document & { startViewTransition?: unknown }).startViewTransition =
      startViewTransition;

    const update = vi.fn();
    await withThemeTransition(update);
    expect(startViewTransition).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledTimes(1);

    await withThemeTransition(update, { respectReducedMotion: false });
    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it("calls document.startViewTransition for default fade transition", async () => {
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    (document as Document & { startViewTransition?: unknown }).startViewTransition =
      startViewTransition;

    const update = vi.fn();
    await withThemeTransition(update);

    expect(startViewTransition).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("animates circular clipPath reveal from event or { x, y } origin", async () => {
    const animate = vi.fn();
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    (document as Document & { startViewTransition?: unknown }).startViewTransition =
      startViewTransition;
    (document.documentElement as HTMLElement & { animate?: unknown }).animate = animate;

    const update = vi.fn();
    await withThemeTransition(update, {
      type: "circle",
      origin: { clientX: 40, clientY: 60 },
      duration: 300,
    });

    expect(animate).toHaveBeenCalledTimes(1);
    const [keyframes, timing] = animate.mock.calls[0] as [
      { clipPath: string[] },
      { duration: number; pseudoElement: string },
    ];
    expect(keyframes.clipPath[0]).toBe("circle(0px at 40px 60px)");
    expect(keyframes.clipPath[1]).toMatch(/^circle\(\d+(\.\d+)?px at 40px 60px\)$/);
    expect(timing.duration).toBe(300);
    expect(timing.pseudoElement).toBe("::view-transition-new(root)");

    await withThemeTransition(update, {
      type: "circle",
      origin: { x: 10, y: 20 },
    });
    const [secondKeyframes] = animate.mock.calls[1] as [{ clipPath: string[] }];
    expect(secondKeyframes.clipPath[0]).toBe("circle(0px at 10px 20px)");
  });

  it("applies an explicit duration to the fade, and leaves the browser default otherwise", async () => {
    const updateTiming = vi.fn();
    const otherUpdateTiming = vi.fn();
    (document as Document & { getAnimations?: unknown }).getAnimations = () => [
      { effect: { pseudoElement: "::view-transition-old(root)", updateTiming } },
      { effect: { pseudoElement: null, updateTiming: otherUpdateTiming } },
    ];
    (document as Document & { startViewTransition?: unknown }).startViewTransition = (
      cb: () => void,
    ) => {
      cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    };

    await withThemeTransition(vi.fn());
    expect(updateTiming).not.toHaveBeenCalled();

    await withThemeTransition(vi.fn(), { duration: 500 });
    expect(updateTiming).toHaveBeenCalledWith({ duration: 500 });
    expect(otherUpdateTiming).not.toHaveBeenCalled();
  });

  it("resolves cleanly without animating when transition ready/finished abort", async () => {
    const animate = vi.fn();
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return {
        ready: Promise.reject(new DOMException("Aborted", "AbortError")),
        finished: Promise.reject(new DOMException("Aborted", "AbortError")),
      };
    });
    (document as Document & { startViewTransition?: unknown }).startViewTransition =
      startViewTransition;
    (document.documentElement as HTMLElement & { animate?: unknown }).animate = animate;

    await expect(
      withThemeTransition(vi.fn(), {
        type: "circle",
        origin: { x: 10, y: 20 },
      }),
    ).resolves.toBeUndefined();
    expect(animate).not.toHaveBeenCalled();
  });

  it("rethrows synchronous and asynchronous errors from update()", async () => {
    const startViewTransition = vi.fn((cb: () => void | Promise<void>) => {
      const done = Promise.resolve().then(cb);
      return { ready: Promise.resolve(), finished: done };
    });
    (document as Document & { startViewTransition?: unknown }).startViewTransition =
      startViewTransition;

    const syncErr = new Error("sync boom");
    await expect(
      withThemeTransition(() => {
        throw syncErr;
      }),
    ).rejects.toBe(syncErr);

    const asyncErr = new Error("async boom");
    await expect(
      withThemeTransition(async () => {
        throw asyncErr;
      }),
    ).rejects.toBe(asyncErr);
  });
});
