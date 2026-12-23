import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, effectScope, h } from "vue";
import { createThemePlugin, provideTheme, useSystemMode, useTheme } from "../vue/index.js";
import { cleanupDOM, createMockLocalStorage, createMockMatchMedia } from "./helpers.js";

describe("@klhapp/theme/vue", () => {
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
    container.remove();
    cleanupDOM();
    vi.unstubAllGlobals();
  });

  it("provides and injects reactive theme state via provideTheme and useTheme", () => {
    let api!: ReturnType<typeof useTheme<"default" | "rose">>;

    const Child = defineComponent({
      setup() {
        // biome-ignore lint/correctness/useHookAtTopLevel: Vue composable inside setup()
        api = useTheme<"default" | "rose">();
        return () => h("div", `${api.mode.value}:${api.resolvedMode.value}:${api.theme.value}`);
      },
    });

    const Root = defineComponent({
      setup() {
        provideTheme({ themes: ["default", "rose"] as const });
        return () => h(Child);
      },
    });

    const app = createApp(Root);
    app.mount(container);

    expect(api.mode.value).toBe("system");
    expect(api.resolvedMode.value).toBe("light");
    expect(api.theme.value).toBe("default");
    expect(media.listenerCount()).toBe(1);

    media.setDark(true);
    expect(api.resolvedMode.value).toBe("dark");

    api.setMode("light");
    expect(api.mode.value).toBe("light");
    expect(api.resolvedMode.value).toBe("light");

    api.setTheme("rose");
    expect(api.theme.value).toBe("rose");
    expect(document.documentElement.getAttribute("data-theme")).toBe("rose");

    app.unmount();
    expect(media.listenerCount()).toBe(0);
  });

  it("works with createThemePlugin via app.use()", () => {
    let api!: ReturnType<typeof useTheme<"default" | "ocean">>;

    const Root = defineComponent({
      setup() {
        // biome-ignore lint/correctness/useHookAtTopLevel: Vue composable inside setup()
        api = useTheme<"default" | "ocean">();
        return () => h("div");
      },
    });

    const app = createApp(Root);
    app.use(createThemePlugin({ themes: ["default", "ocean"] as const, defaultMode: "dark" }));
    app.mount(container);

    expect(api.mode.value).toBe("dark");
    expect(api.resolvedMode.value).toBe("dark");
    expect(api.theme.value).toBe("default");

    api.setTheme("ocean");
    expect(api.theme.value).toBe("ocean");

    app.unmount();
    expect(media.listenerCount()).toBe(0);
  });

  it("throws when useTheme is called without provider or plugin", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    let thrown: unknown;

    const Root = defineComponent({
      setup() {
        try {
          // biome-ignore lint/correctness/useHookAtTopLevel: Vue composable inside setup()
          useTheme();
        } catch (err) {
          thrown = err;
        }
        return () => h("div");
      },
    });

    const app = createApp(Root);
    app.mount(container);
    app.unmount();
    warnSpy.mockRestore();

    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toContain("useTheme must be used within");
  });

  it("useSystemMode reacts to OS changes and cleans up on scope dispose", () => {
    const scope = effectScope();
    let sys!: ReturnType<typeof useSystemMode>;

    scope.run(() => {
      sys = useSystemMode();
    });

    expect(sys.value).toBe("light");
    expect(media.listenerCount()).toBe(1);

    media.setDark(true);
    expect(sys.value).toBe("dark");

    scope.stop();
    expect(media.listenerCount()).toBe(0);
  });

  it("cleans up createThemePlugin on unmount even when app.onUnmount is unavailable (Vue 3.3/3.4)", () => {
    const Root = defineComponent({
      setup() {
        return () => h("div");
      },
    });

    const app = createApp(Root);
    Object.defineProperty(app, "onUnmount", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    app.use(createThemePlugin({ themes: ["default", "ocean"] as const }));
    app.mount(container);

    expect(media.listenerCount()).toBe(1);
    app.unmount();
    expect(media.listenerCount()).toBe(0);
  });

  it("useSystemMode does not leak a listener when called outside an effect scope", () => {
    const sys = useSystemMode();
    expect(sys.value).toBe("light");
    expect(media.listenerCount()).toBe(0);
  });
});
