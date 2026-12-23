import { type ColorMode, createThemeManager } from "@klhapp/theme";
import { applyThemeColor } from "@klhapp/theme/meta";
import { withThemeTransition } from "@klhapp/theme/transition";
import { highlightToFragment } from "./highlight.ts";
import { icons } from "./icons.ts";
import "./index.css";
import logoUrl from "./logo.webp";
import { FRAMEWORK_SNIPPETS } from "./snippets.ts";

const THEMES = ["default", "rose", "ocean", "forest"] as const;
type DemoTheme = (typeof THEMES)[number];
type TransitionStyle = "circle" | "fade" | "off";

interface PaletteSpec {
  label: string;
  tone: string;
  light: { bg: string; surface: string; accent: string };
  dark: { bg: string; surface: string; accent: string };
}

const THEME_META: Record<DemoTheme, PaletteSpec> = {
  default: {
    label: "Default",
    tone: "Indigo",
    light: { bg: "#f8fafc", surface: "#e2e8f0", accent: "#4f46e5" },
    dark: { bg: "#0b0f19", surface: "#1e293b", accent: "#818cf8" },
  },
  rose: {
    label: "Rose",
    tone: "Crimson",
    light: { bg: "#fff1f2", surface: "#fecdd3", accent: "#e11d48" },
    dark: { bg: "#1c0d14", surface: "#4c2335", accent: "#fb7185" },
  },
  ocean: {
    label: "Ocean",
    tone: "Sky",
    light: { bg: "#f0f9ff", surface: "#bae6fd", accent: "#0284c7" },
    dark: { bg: "#081421", surface: "#1e3e63", accent: "#38bdf8" },
  },
  forest: {
    label: "Forest",
    tone: "Emerald",
    light: { bg: "#ecfdf5", surface: "#a7f3d0", accent: "#059669" },
    dark: { bg: "#071813", surface: "#1c4d3f", accent: "#34d399" },
  },
};

const MODES: readonly { id: ColorMode; label: string; icon: () => SVGSVGElement }[] = [
  { id: "light", label: "Light", icon: () => icons.sun() },
  { id: "dark", label: "Dark", icon: () => icons.moon() },
  { id: "system", label: "System", icon: () => icons.monitor() },
];

const TRANSITIONS: readonly { id: TransitionStyle; label: string }[] = [
  { id: "circle", label: "Circle Reveal" },
  { id: "fade", label: "Fade" },
  { id: "off", label: "Off" },
];

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  children?: (Node | string | null | undefined)[],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (children) {
    for (const child of children) {
      if (child != null) node.append(child);
    }
  }
  return node;
}

function inlineCode(text: string): HTMLElement {
  const code = document.createElement("code");
  code.textContent = text;
  return code;
}

// Initialize framework-agnostic theme manager
const manager = createThemeManager<DemoTheme>({
  defaultMode: "system",
  themes: THEMES,
});

let transitionStyle: TransitionStyle = "circle";
let activeTab = FRAMEWORK_SNIPPETS[0].id;
const supportsViewTransition = "startViewTransition" in document;

function runUpdate(update: () => void, event: MouseEvent): void {
  if (transitionStyle === "off") {
    update();
    return;
  }
  const root = document.documentElement;
  if (transitionStyle === "circle") {
    root.dataset.vt = "circle";
  } else {
    delete root.dataset.vt;
  }
  void withThemeTransition(update, {
    type: transitionStyle,
    origin: event,
    duration: 420,
  }).finally(() => {
    delete root.dataset.vt;
  });
}

async function copyWithFeedback(
  text: string,
  onCopied: () => void,
  onReset: () => void,
): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    onCopied();
    window.setTimeout(onReset, 1500);
  } catch {
    // Clipboard unavailable
  }
}

// --- Build Page DOM ---
const appRoot = document.getElementById("root");
if (!appRoot) throw new Error("#root not found");

// 1. Hero
const logoImg = el("img", "brand-logo");
logoImg.src = logoUrl;
logoImg.alt = "@klhapp/theme logo";
logoImg.width = 40;
logoImg.height = 40;

const installIconSlot = el("span", undefined, [icons.copy("icon-xs icon-muted")]);
const installBtn = el("button", "install-pill", [
  inlineCode("pnpm add @klhapp/theme"),
  installIconSlot,
]);
installBtn.type = "button";
installBtn.title = "Copy install command";
installBtn.addEventListener("click", () => {
  void copyWithFeedback(
    "pnpm add @klhapp/theme",
    () => installIconSlot.replaceChildren(icons.check("icon-xs icon-accent")),
    () => installIconSlot.replaceChildren(icons.copy("icon-xs icon-muted")),
  );
});

const githubLink = el("a", "icon-link", [icons.github("icon-md")]);
githubLink.href = "https://github.com/klhq/theme";
githubLink.target = "_blank";
githubLink.rel = "noreferrer";
githubLink.setAttribute("aria-label", "GitHub repository");
githubLink.title = "GitHub";

const npmLink = el("a", "icon-link", [icons.npm("icon-lg")]);
npmLink.href = "https://www.npmjs.com/package/@klhapp/theme";
npmLink.target = "_blank";
npmLink.rel = "noreferrer";
npmLink.setAttribute("aria-label", "npm package");
npmLink.title = "npm";

const hero = el("header", "hero", [
  el("div", "hero-top", [
    el("div", "brand", [
      logoImg,
      el("div", undefined, [
        el("h1", undefined, ["@klhapp/theme"]),
        el("p", "tagline", [
          "Dual-axis ",
          inlineCode("mode"),
          " × ",
          inlineCode("theme"),
          " manager · SSR · ",
          inlineCode("light-dark()"),
          " · 12 entrypoints",
        ]),
      ]),
    ]),
    el("div", "hero-actions", [installBtn, el("nav", "icon-nav", [githubLink, npmLink])]),
  ]),
]);

// 2. Interactive Playground
const tabSyncBtn = el("button", "ghost-btn", [
  el("span", undefined, ["Test tab sync"]),
  icons.externalLink("icon-xs"),
]);
tabSyncBtn.type = "button";
tabSyncBtn.title = "Open a second tab to verify cross-tab localStorage sync";
tabSyncBtn.addEventListener("click", () => {
  window.open(window.location.href, "_blank", "noopener");
});

const modeButtons = new Map<ColorMode, HTMLButtonElement>();
const segmented = el("div", "segmented");
segmented.setAttribute("role", "group");
segmented.setAttribute("aria-label", "Color mode");

for (const m of MODES) {
  const btn = el("button", "seg-btn", [m.icon(), el("span", undefined, [m.label])]);
  btn.type = "button";
  btn.addEventListener("click", (e) => runUpdate(() => manager.setMode(m.id), e));
  modeButtons.set(m.id, btn);
  segmented.appendChild(btn);
}

interface PaletteCardRefs {
  btn: HTMLButtonElement;
  preview: HTMLSpanElement;
  bar: HTMLSpanElement;
  dot: HTMLSpanElement;
  check: HTMLSpanElement;
}

const paletteCards = new Map<DemoTheme, PaletteCardRefs>();
const paletteGrid = el("div", "palette-grid");
paletteGrid.setAttribute("role", "group");
paletteGrid.setAttribute("aria-label", "Palette theme");

for (const t of THEMES) {
  const info = THEME_META[t];
  const bar = el("span", "palette-bar");
  const dot = el("span", "palette-dot");
  const preview = el("span", "palette-preview", [bar, dot]);
  const check = el("span", "palette-check", [icons.check("icon-2xs")]);
  check.setAttribute("aria-hidden", "true");

  const btn = el("button", "palette-card", [
    preview,
    el("span", "palette-meta", [
      el("span", "palette-name", [info.label]),
      el("span", "palette-tone", [info.tone]),
    ]),
    check,
  ]);
  btn.type = "button";
  btn.addEventListener("click", (e) => runUpdate(() => manager.setTheme(t), e));
  paletteCards.set(t, { btn, preview, bar, dot, check });
  paletteGrid.appendChild(btn);
}

const transitionButtons = new Map<TransitionStyle, HTMLButtonElement>();
const chipRow = el("div", "chip-row");
chipRow.setAttribute("role", "group");
chipRow.setAttribute("aria-label", "View transition style");

for (const item of TRANSITIONS) {
  const btn = el("button", "chip", [item.label]);
  btn.type = "button";
  btn.addEventListener("click", () => {
    transitionStyle = item.id;
    syncTransitionButtons();
  });
  transitionButtons.set(item.id, btn);
  chipRow.appendChild(btn);
}

function syncTransitionButtons(): void {
  for (const [id, btn] of transitionButtons) {
    const active = transitionStyle === id;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  }
}

const playgroundCard = el("section", "card card-wide", [
  el("div", "card-header", [
    el("div", undefined, [
      el("h2", undefined, ["Interactive Playground"]),
      el("p", "card-desc", [
        "Switch ",
        inlineCode("mode"),
        " (light / dark) and ",
        inlineCode("theme"),
        " (palette) independently.",
      ]),
    ]),
    tabSyncBtn,
  ]),
  el("div", "axes-layout", [
    el("div", "control-group", [
      el("div", "control-label", [
        el("span", undefined, ["Color Mode"]),
        el("span", "hint", [
          inlineCode(".light"),
          " / ",
          inlineCode(".dark"),
          " + ",
          inlineCode("color-scheme"),
        ]),
      ]),
      segmented,
    ]),
    el("div", "control-group", [
      el("div", "control-label", [
        el("span", undefined, ["Palette Theme"]),
        el("span", "hint", [inlineCode("data-theme"), " attribute"]),
      ]),
      paletteGrid,
    ]),
  ]),
  el("div", "toolbar-row", [
    el("div", "toolbar-label", [
      el("span", undefined, ["View Transition"]),
      el("span", "hint", [
        inlineCode("@klhapp/theme/transition"),
        supportsViewTransition ? "" : " (fallback)",
      ]),
    ]),
    chipRow,
  ]),
]);

// 3. Live DOM & Meta Inspector
const statePill = el("span", "state-pill");
const domCodeEl = el("code");
const sysChipCode = inlineCode("n/a");
const resolvedChipCode = inlineCode("light");
const themeChipCode = inlineCode("default");

const inspectorCard = el("section", "card", [
  el("div", "card-header", [el("h2", undefined, ["Live DOM & Meta"]), statePill]),
  el("pre", "dom-preview", [domCodeEl]),
  el("div", "meta-chips", [
    el("span", "meta-chip", [el("span", "meta-key", ["system"]), sysChipCode]),
    el("span", "meta-chip", [el("span", "meta-key", ["resolved"]), resolvedChipCode]),
    el("span", "meta-chip", [el("span", "meta-key", ["theme"]), themeChipCode]),
  ]),
]);

// 4. Native Browser Controls (pure native elements to showcase CSS color-scheme)
const textInput = el("input");
textInput.type = "text";
textInput.value = "@klhapp/theme";

const nativeSelect = el("select");
for (const opt of ["React", "Vue 3", "Svelte", "SolidJS", "Preact", "Astro", "Vanilla"]) {
  const option = el("option", undefined, [opt]);
  option.value = opt.toLowerCase();
  nativeSelect.appendChild(option);
}

const dateInput = el("input");
dateInput.type = "date";
dateInput.value = "2026-06-01";

const rangeLabel = el("span", undefined, ["Range (65%)"]);
const rangeInput = el("input");
rangeInput.type = "range";
rangeInput.min = "0";
rangeInput.max = "100";
rangeInput.value = "65";

const progressEl = el("progress");
progressEl.max = 100;
progressEl.value = 65;

rangeInput.addEventListener("input", () => {
  const val = Number(rangeInput.value);
  rangeLabel.textContent = `Range (${val}%)`;
  progressEl.value = val;
});

const checkboxInput = el("input");
checkboxInput.type = "checkbox";
checkboxInput.checked = true;

const nativeCard = el("section", "card", [
  el("div", undefined, [
    el("h2", undefined, ["Native Browser Controls"]),
    el("p", "card-desc", [
      "Unstyled inputs adapt automatically via CSS ",
      inlineCode("color-scheme"),
      ".",
    ]),
  ]),
  el("div", "native-grid", [
    el("label", "field", [el("span", undefined, ["Text input"]), textInput]),
    el("label", "field", [el("span", undefined, ["Select"]), nativeSelect]),
    el("label", "field", [el("span", undefined, ["Date picker"]), dateInput]),
    el("label", "field", [rangeLabel, rangeInput]),
    el("label", "field-inline", [checkboxInput, el("span", undefined, ["Native checkbox"])]),
    el("div", "field", [el("span", undefined, ["Progress"]), progressEl]),
  ]),
]);

// 5. Framework Quick Start
const copySnippetBtn = el("button", "ghost-btn", [
  icons.copy("icon-xs"),
  el("span", undefined, ["Copy snippet"]),
]);
copySnippetBtn.type = "button";

const tabsBar = el("div", "tabs");
tabsBar.setAttribute("role", "tablist");
tabsBar.setAttribute("aria-label", "Framework examples");

const snippetSubpathCode = inlineCode("");
const snippetCodeEl = el("code");
const tabButtons = new Map<string, HTMLButtonElement>();

for (const item of FRAMEWORK_SNIPPETS) {
  const tab = el("button", "tab", [item.label]);
  tab.type = "button";
  tab.setAttribute("role", "tab");
  tab.addEventListener("click", () => {
    activeTab = item.id;
    renderActiveSnippet();
  });
  tabButtons.set(item.id, tab);
  tabsBar.appendChild(tab);
}

function getActiveSnippet() {
  return FRAMEWORK_SNIPPETS.find((item) => item.id === activeTab) ?? FRAMEWORK_SNIPPETS[0];
}

function renderActiveSnippet(): void {
  const snippet = getActiveSnippet();
  for (const [id, btn] of tabButtons) {
    const active = id === snippet.id;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  }
  snippetSubpathCode.textContent = snippet.subpath;
  snippetCodeEl.replaceChildren(highlightToFragment(snippet.code));
}

copySnippetBtn.addEventListener("click", () => {
  const snippet = getActiveSnippet();
  void copyWithFeedback(
    snippet.code,
    () =>
      copySnippetBtn.replaceChildren(
        icons.check("icon-xs icon-accent"),
        el("span", undefined, ["Copied"]),
      ),
    () =>
      copySnippetBtn.replaceChildren(
        icons.copy("icon-xs"),
        el("span", undefined, ["Copy snippet"]),
      ),
  );
});

const snippetsCard = el("section", "card card-wide", [
  el("div", "card-header", [
    el("div", undefined, [
      el("h2", undefined, ["Framework Quick Start"]),
      el("p", "card-desc", [
        "Import only the subpath you need — all framework peers are optional.",
      ]),
    ]),
    copySnippetBtn,
  ]),
  tabsBar,
  el("div", "snippet-box", [
    el("div", "snippet-subpath", [snippetSubpathCode]),
    el("pre", "code-block", [snippetCodeEl]),
  ]),
]);

// 6. Footer
const footer = el("footer", "footer", [
  el("p", undefined, [
    "Zero-framework Vanilla demo · < 2.5 kB brotli core · FOUC script via ",
    inlineCode("@klhapp/theme/ssr"),
    " · Transitions via ",
    inlineCode("@klhapp/theme/transition"),
    " · Meta sync via ",
    inlineCode("@klhapp/theme/meta"),
  ]),
]);

const page = el("div", "page", [
  hero,
  el("main", "grid", [playgroundCard, inspectorCard, nativeCard, snippetsCard]),
  footer,
]);

appRoot.replaceChildren(page);

// --- Reactive Sync with ThemeManager + MutationObserver ---
function updateDomInspector(): void {
  const rootEl = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  const markup = `<html
  class="${rootEl.className || "(none)"}"
  data-theme="${rootEl.getAttribute("data-theme") ?? "(none)"}"
  style="color-scheme: ${rootEl.style.colorScheme || "(none)"}"
>
<meta name="theme-color" content="${meta?.content ?? "(none)"}" />`;
  domCodeEl.replaceChildren(highlightToFragment(markup));
}

function syncStateUI(): void {
  const { mode, resolvedMode, systemMode, theme } = manager.getSnapshot();

  // Sync <meta name="theme-color">
  const palette = THEME_META[theme] ?? THEME_META.default;
  applyThemeColor(resolvedMode === "dark" ? palette.dark.bg : palette.light.bg);

  // Sync Mode Segmented Control
  for (const [id, btn] of modeButtons) {
    const active = mode === id;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", String(active));
  }

  // Sync Palette Swatch Cards
  for (const [t, refs] of paletteCards) {
    const info = THEME_META[t];
    const colors = resolvedMode === "dark" ? info.dark : info.light;
    const active = theme === t;
    refs.btn.classList.toggle("active", active);
    refs.btn.setAttribute("aria-pressed", String(active));
    refs.btn.style.setProperty("--card-accent", colors.accent);
    refs.preview.style.backgroundColor = colors.bg;
    refs.bar.style.backgroundColor = colors.surface;
    refs.dot.style.backgroundColor = colors.accent;
    refs.check.hidden = !active;
  }

  // Sync Inspector status chips
  if (mode === "system") {
    statePill.replaceChildren(
      inlineCode(mode),
      el("span", "arrow", ["→"]),
      inlineCode(resolvedMode),
    );
  } else {
    statePill.replaceChildren(inlineCode(mode));
  }
  sysChipCode.textContent = systemMode ?? "n/a";
  resolvedChipCode.textContent = resolvedMode;
  themeChipCode.textContent = theme;

  updateDomInspector();
}

const observer = new MutationObserver(updateDomInspector);
observer.observe(document.documentElement, {
  attributes: true,
  attributeFilter: ["class", "data-theme", "style"],
});
const metaEl = document.querySelector('meta[name="theme-color"]');
if (metaEl) {
  observer.observe(metaEl, { attributes: true, attributeFilter: ["content"] });
}

manager.subscribe(syncStateUI);
syncTransitionButtons();
renderActiveSnippet();
syncStateUI();
