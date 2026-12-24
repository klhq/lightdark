export type ThemeTransitionType = "fade" | "circle";

export interface ThemeTransitionOptions {
  /** Animation style. @default 'fade' */
  type?: ThemeTransitionType;
  /** Origin point for `type: "circle"` (e.g. a MouseEvent / PointerEvent or `{ x, y }`). Defaults to viewport center. */
  origin?: { x: number; y: number } | { clientX: number; clientY: number };
  /** Animation duration in milliseconds. @default 400 for `"circle"`, the browser's own for `"fade"` */
  duration?: number;
  /** CSS easing string (used by `type: "circle"`). @default 'ease-in-out' */
  easing?: string;
  /** Skip animation when `prefers-reduced-motion: reduce` matches. @default true */
  respectReducedMotion?: boolean;
}

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

/**
 * Wraps a mode/theme update with the View Transitions API (`document.startViewTransition`).
 * Falls back cleanly to calling `update()` directly on the server, in unsupported browsers,
 * or when the user prefers reduced motion.
 */
export async function withThemeTransition(
  update: () => void | Promise<void>,
  options: ThemeTransitionOptions = {},
): Promise<void> {
  const {
    type = "fade",
    origin,
    duration,
    easing = "ease-in-out",
    respectReducedMotion = true,
  } = options;

  if (typeof document === "undefined") {
    await update();
    return;
  }

  if (
    respectReducedMotion &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    await update();
    return;
  }

  const startViewTransition = (
    document as Document & {
      startViewTransition?: (cb: () => void | Promise<void>) => ViewTransitionLike;
    }
  ).startViewTransition;

  if (typeof startViewTransition !== "function") {
    await update();
    return;
  }

  let hasUpdateError = false;
  let updateError: unknown;

  const transition = startViewTransition.call(document, async () => {
    try {
      await update();
    } catch (err) {
      hasUpdateError = true;
      updateError = err;
      throw err;
    }
  });

  if (type === "circle") {
    const vw = typeof window !== "undefined" ? window.innerWidth : 0;
    const vh = typeof window !== "undefined" ? window.innerHeight : 0;
    const x = origin ? ("clientX" in origin ? origin.clientX : origin.x) : vw / 2;
    const y = origin ? ("clientY" in origin ? origin.clientY : origin.y) : vh / 2;
    const endRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

    try {
      await transition.ready;
      document.documentElement.animate?.(
        {
          clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`],
        },
        {
          duration: duration ?? 400,
          easing,
          pseudoElement: "::view-transition-new(root)",
        },
      );
    } catch {
      // Ignore aborted transitions
    }
  } else if (duration !== undefined) {
    try {
      await transition.ready;
      // The cross-fade is the browser's own animation, so retime it in place.
      for (const { effect } of document.getAnimations?.() ?? []) {
        const pseudo = (effect as KeyframeEffect | null)?.pseudoElement;
        if (pseudo?.startsWith("::view-transition")) effect?.updateTiming({ duration });
      }
    } catch {
      // Ignore aborted transitions
    }
  }

  try {
    await transition.finished;
  } catch {
    // Ignore aborted transitions
  }

  if (hasUpdateError) {
    throw updateError;
  }
}
