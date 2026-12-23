import { applyThemeColor } from "@klhapp/theme/meta";
import { useTheme } from "@klhapp/theme/react";
import { withThemeTransition } from "@klhapp/theme/transition";
import { type CSSProperties, type MouseEvent, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import logoUrl from "../../assets/logo.png";
import { HighlightedCode } from "./highlight.tsx";
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  GitHubIcon,
  MonitorIcon,
  MoonIcon,
  NpmIcon,
  SunIcon,
} from "./icons.tsx";
import { FRAMEWORK_SNIPPETS } from "./snippets.ts";

type DemoTheme = "default" | "rose" | "ocean" | "forest";
type TransitionStyle = "circle" | "fade" | "off";

const MODES = [
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "dark", label: "Dark", Icon: MoonIcon },
  { id: "system", label: "System", Icon: MonitorIcon },
] as const;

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

const TRANSITION_STYLES: readonly { id: TransitionStyle; label: string }[] = [
  { id: "circle", label: "Circle Reveal" },
  { id: "fade", label: "Fade" },
  { id: "off", label: "Off" },
];

interface DomSnapshot {
  className: string;
  dataTheme: string;
  colorScheme: string;
  metaThemeColor: string;
}

function readDomSnapshot(): DomSnapshot {
  const el = document.documentElement;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  return {
    className: el.className || "(none)",
    dataTheme: el.getAttribute("data-theme") ?? "(none)",
    colorScheme: el.style.colorScheme || "(none)",
    metaThemeColor: meta?.content ?? "(none)",
  };
}

function App() {
  const { mode, resolvedMode, systemMode, setMode, theme, themes, setTheme } =
    useTheme<DemoTheme>();
  const [transitionStyle, setTransitionStyle] = useState<TransitionStyle>("circle");
  const [activeTab, setActiveTab] = useState<string>("react");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [dom, setDom] = useState<DomSnapshot>(() => readDomSnapshot());
  const [rangeValue, setRangeValue] = useState(65);

  const supportsViewTransition =
    typeof document !== "undefined" && "startViewTransition" in document;

  // Keep <meta name="theme-color"> synced via @klhapp/theme/meta
  useEffect(() => {
    const palette = THEME_META[theme] ?? THEME_META.default;
    applyThemeColor(resolvedMode === "dark" ? palette.dark.bg : palette.light.bg);
    setDom(readDomSnapshot());
  }, [theme, resolvedMode, mode]);

  // Observe live DOM mutations on <html> and <meta name="theme-color">
  useEffect(() => {
    const update = () => setDom(readDomSnapshot());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "style"],
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      observer.observe(meta, { attributes: true, attributeFilter: ["content"] });
    }
    update();
    return () => observer.disconnect();
  }, []);

  const runUpdate = (update: () => void, event: MouseEvent<HTMLButtonElement>) => {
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
    void withThemeTransition(
      () => {
        flushSync(update);
      },
      {
        type: transitionStyle,
        origin: event.nativeEvent,
        duration: 420,
      },
    ).finally(() => {
      delete root.dataset.vt;
    });
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const activeSnippet =
    FRAMEWORK_SNIPPETS.find((item) => item.id === activeTab) ?? FRAMEWORK_SNIPPETS[0];

  return (
    <div className="page">
      <header className="hero">
        <div className="hero-top">
          <div className="brand">
            <img
              src={logoUrl}
              alt="@klhapp/theme logo"
              width={40}
              height={40}
              className="brand-logo"
            />
            <div>
              <h1>@klhapp/theme</h1>
              <p className="tagline">
                Dual-axis <code>mode</code> × <code>theme</code> manager · SSR ·{" "}
                <code>light-dark()</code> · 12 entrypoints
              </p>
            </div>
          </div>

          <div className="hero-actions">
            <button
              type="button"
              className="install-pill"
              onClick={() => void copyText("install", "pnpm add @klhapp/theme")}
              title="Copy install command"
            >
              <code>pnpm add @klhapp/theme</code>
              {copiedKey === "install" ? (
                <CheckIcon className="icon-xs icon-accent" />
              ) : (
                <CopyIcon className="icon-xs icon-muted" />
              )}
            </button>

            <nav className="icon-nav" aria-label="External links">
              <a
                href="https://github.com/klhq/theme"
                target="_blank"
                rel="noreferrer"
                className="icon-link"
                aria-label="GitHub repository"
                title="GitHub"
              >
                <GitHubIcon className="icon-md" />
              </a>
              <a
                href="https://www.npmjs.com/package/@klhapp/theme"
                target="_blank"
                rel="noreferrer"
                className="icon-link"
                aria-label="npm package"
                title="npm"
              >
                <NpmIcon className="icon-lg" />
              </a>
            </nav>
          </div>
        </div>
      </header>

      <main className="grid">
        {/* Interactive Playground */}
        <section className="card card-wide" aria-labelledby="playground-heading">
          <div className="card-header">
            <div>
              <h2 id="playground-heading">Interactive Playground</h2>
              <p className="card-desc">
                Switch <code>mode</code> (light / dark) and <code>theme</code> (palette)
                independently.
              </p>
            </div>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => window.open(window.location.href, "_blank", "noopener")}
              title="Open a second tab to verify cross-tab localStorage sync"
            >
              <span>Test tab sync</span>
              <ExternalLinkIcon className="icon-xs" />
            </button>
          </div>

          <div className="axes-layout">
            {/* Axis 1: Color Mode */}
            <div className="control-group">
              <div className="control-label">
                <span>Color Mode</span>
                <span className="hint">
                  <code>.light</code> / <code>.dark</code> + <code>color-scheme</code>
                </span>
              </div>
              <div className="segmented" role="group" aria-label="Color mode">
                {MODES.map(({ id, label, Icon }) => {
                  const active = mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={active}
                      className={active ? "seg-btn active" : "seg-btn"}
                      onClick={(e) => runUpdate(() => setMode(id), e)}
                    >
                      <Icon className="icon-sm" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Axis 2: Palette Theme */}
            <div className="control-group">
              <div className="control-label">
                <span>Palette Theme</span>
                <span className="hint">
                  <code>data-theme</code> attribute
                </span>
              </div>
              <div className="palette-grid" role="group" aria-label="Palette theme">
                {themes.map((t) => {
                  const info = THEME_META[t];
                  const colors = resolvedMode === "dark" ? info.dark : info.light;
                  const active = theme === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      className={active ? "palette-card active" : "palette-card"}
                      style={{ "--card-accent": colors.accent } as CSSProperties}
                      onClick={(e) => runUpdate(() => setTheme(t), e)}
                    >
                      <span className="palette-preview" style={{ backgroundColor: colors.bg }}>
                        <span
                          className="palette-bar"
                          style={{ backgroundColor: colors.surface }}
                        />
                        <span
                          className="palette-dot"
                          style={{ backgroundColor: colors.accent }}
                        />
                      </span>
                      <span className="palette-meta">
                        <span className="palette-name">{info.label}</span>
                        <span className="palette-tone">{info.tone}</span>
                      </span>
                      {active && (
                        <span className="palette-check" aria-hidden="true">
                          <CheckIcon className="icon-2xs" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Secondary toolbar: View Transition */}
          <div className="toolbar-row">
            <div className="toolbar-label">
              <span>View Transition</span>
              <span className="hint">
                <code>@klhapp/theme/transition</code>
                {!supportsViewTransition ? " (fallback)" : ""}
              </span>
            </div>
            <div className="chip-row" role="group" aria-label="View transition style">
              {TRANSITION_STYLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={transitionStyle === item.id}
                  className={transitionStyle === item.id ? "chip active" : "chip"}
                  onClick={() => setTransitionStyle(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Live DOM & State Inspector */}
        <section className="card" aria-labelledby="inspector-heading">
          <div className="card-header">
            <h2 id="inspector-heading">Live DOM &amp; Meta</h2>
            <span className="state-pill">
              <code>{mode}</code>
              {mode === "system" && (
                <>
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                  <code>{resolvedMode}</code>
                </>
              )}
            </span>
          </div>

          <pre className="dom-preview">
            <code>
              <HighlightedCode
                code={`<html
  class="${dom.className}"
  data-theme="${dom.dataTheme}"
  style="color-scheme: ${dom.colorScheme}"
>
<meta name="theme-color" content="${dom.metaThemeColor}" />`}
              />
            </code>
          </pre>

          <div className="meta-chips">
            <span className="meta-chip">
              <span className="meta-key">system</span>
              <code>{systemMode ?? "n/a"}</code>
            </span>
            <span className="meta-chip">
              <span className="meta-key">resolved</span>
              <code>{resolvedMode}</code>
            </span>
            <span className="meta-chip">
              <span className="meta-key">theme</span>
              <code>{theme}</code>
            </span>
          </div>
        </section>

        {/* Native Controls Showcase */}
        <section className="card" aria-labelledby="native-heading">
          <div>
            <h2 id="native-heading">Native Browser Controls</h2>
            <p className="card-desc">
              Unstyled inputs adapt automatically via CSS <code>color-scheme</code>.
            </p>
          </div>

          <div className="native-grid">
            <label className="field">
              <span>Text input</span>
              <input type="text" defaultValue="@klhapp/theme" />
            </label>

            <label className="field">
              <span>Select</span>
              <select defaultValue="react">
                <option value="react">React</option>
                <option value="vue">Vue 3</option>
                <option value="svelte">Svelte</option>
                <option value="solid">SolidJS</option>
                <option value="preact">Preact</option>
                <option value="astro">Astro</option>
                <option value="vanilla">Vanilla</option>
              </select>
            </label>

            <label className="field">
              <span>Date picker</span>
              <input type="date" defaultValue="2026-06-01" />
            </label>

            <label className="field">
              <span>Range ({rangeValue}%)</span>
              <input
                type="range"
                min={0}
                max={100}
                value={rangeValue}
                onChange={(e) => setRangeValue(Number(e.target.value))}
              />
            </label>

            <label className="field-inline">
              <input type="checkbox" defaultChecked />
              <span>Native checkbox</span>
            </label>

            <div className="field">
              <span>Progress</span>
              <progress value={rangeValue} max={100} />
            </div>
          </div>
        </section>

        {/* Framework Quick-Start Tabs */}
        <section className="card card-wide" aria-labelledby="snippets-heading">
          <div className="card-header">
            <div>
              <h2 id="snippets-heading">Framework Quick Start</h2>
              <p className="card-desc">
                Import only the subpath you need — all framework peers are optional.
              </p>
            </div>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => void copyText(activeSnippet.id, activeSnippet.code)}
            >
              {copiedKey === activeSnippet.id ? (
                <>
                  <CheckIcon className="icon-xs icon-accent" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <CopyIcon className="icon-xs" />
                  <span>Copy snippet</span>
                </>
              )}
            </button>
          </div>

          <div className="tabs" role="tablist" aria-label="Framework examples">
            {FRAMEWORK_SNIPPETS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeTab === item.id}
                className={activeTab === item.id ? "tab active" : "tab"}
                onClick={() => setActiveTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="snippet-box" role="tabpanel">
            <div className="snippet-subpath">
              <code>{activeSnippet.subpath}</code>
            </div>
            <pre className="code-block">
              <code>
                <HighlightedCode code={activeSnippet.code} />
              </code>
            </pre>
          </div>
        </section>
      </main>

      <footer className="footer">
        <p>
          Zero runtime deps · &lt; 2.5 kB brotli · FOUC script via <code>@klhapp/theme/ssr</code> ·
          View transitions via <code>@klhapp/theme/transition</code> · Meta sync via{" "}
          <code>@klhapp/theme/meta</code>
        </p>
      </footer>
    </div>
  );
}

export default App;
