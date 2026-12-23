import { applyThemeColor } from "@klhapp/theme/meta";
import { useTheme } from "@klhapp/theme/react";
import { withThemeTransition } from "@klhapp/theme/transition";
import { type MouseEvent, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { HighlightedCode } from "./highlight.tsx";
import { FRAMEWORK_SNIPPETS } from "./snippets.ts";

type DemoTheme = "default" | "rose" | "ocean" | "forest";
type TransitionStyle = "circle" | "fade" | "off";

const MODES = [
  { id: "light", label: "Light", icon: "☀️" },
  { id: "dark", label: "Dark", icon: "🌙" },
  { id: "system", label: "System", icon: "💻" },
] as const;

const THEME_META: Record<
  DemoTheme,
  { label: string; swatch: string; metaLight: string; metaDark: string }
> = {
  default: {
    label: "Default",
    swatch: "#4f46e5",
    metaLight: "#f8fafc",
    metaDark: "#0b0f19",
  },
  rose: {
    label: "Rose",
    swatch: "#e11d48",
    metaLight: "#fff1f2",
    metaDark: "#1c0d14",
  },
  ocean: {
    label: "Ocean",
    swatch: "#0284c7",
    metaLight: "#f0f9ff",
    metaDark: "#081421",
  },
  forest: {
    label: "Forest",
    swatch: "#059669",
    metaLight: "#ecfdf5",
    metaDark: "#071813",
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
    applyThemeColor(resolvedMode === "dark" ? palette.metaDark : palette.metaLight);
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

  const runUpdate = (update: () => void, event?: MouseEvent<HTMLButtonElement>) => {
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
        origin: event?.nativeEvent,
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
            <span className="brand-dot" aria-hidden="true" />
            <h1>@klhapp/theme</h1>
          </div>
          <nav className="hero-links" aria-label="External links">
            <a href="https://github.com/klhq/theme" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a
              href="https://www.npmjs.com/package/@klhapp/theme"
              target="_blank"
              rel="noreferrer"
            >
              npm
            </a>
          </nav>
        </div>

        <p className="subtitle">
          Framework-agnostic <strong>color-scheme</strong> (<code>mode</code>) and{" "}
          <strong>palette</strong> (<code>theme</code>) manager with first-class SSR, CSS{" "}
          <code>light-dark()</code>, View Transitions, and 12 tree-shakeable entrypoints.
        </p>

        <div className="meta-row">
          <div className="badges">
            <span className="badge">&lt; 2.5 kB brotli</span>
            <span className="badge">Zero runtime deps</span>
            <span className="badge">12 entrypoints</span>
          </div>

          <button
            type="button"
            className="install-pill"
            onClick={() => void copyText("install", "pnpm add @klhapp/theme")}
            title="Copy install command"
          >
            <code>pnpm add @klhapp/theme</code>
            <span className="copy-label">{copiedKey === "install" ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </header>

      <main className="grid">
        {/* Interactive Playground */}
        <section className="card card-wide" aria-labelledby="playground-heading">
          <div className="card-header">
            <h2 id="playground-heading">Interactive Playground</h2>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => window.open(window.location.href, "_blank", "noopener")}
            >
              Open second tab (test sync) ↗
            </button>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>Color Mode</span>
              <span className="hint">
                Drives <code>.light</code> / <code>.dark</code> + CSS <code>color-scheme</code>
              </span>
            </div>
            <div className="button-row" role="group" aria-label="Color mode">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={mode === m.id}
                  className={mode === m.id ? "pill active" : "pill"}
                  onClick={(e) => runUpdate(() => setMode(m.id), e)}
                >
                  <span aria-hidden="true">{m.icon}</span> {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>Palette Theme</span>
              <span className="hint">
                Drives <code>data-theme</code> independently of dark/light mode
              </span>
            </div>
            <div className="button-row" role="group" aria-label="Palette theme">
              {themes.map((t) => {
                const info = THEME_META[t];
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={theme === t}
                    className={theme === t ? "pill active" : "pill"}
                    onClick={(e) => runUpdate(() => setTheme(t), e)}
                  >
                    <span
                      className="swatch"
                      style={{ backgroundColor: info.swatch }}
                      aria-hidden="true"
                    />
                    {info.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="control-group">
            <div className="control-label">
              <span>View Transition</span>
              <span className="hint">
                Powered by <code>@klhapp/theme/transition</code>
                {!supportsViewTransition ? " (browser fallback active)" : ""}
              </span>
            </div>
            <div className="button-row" role="group" aria-label="View transition style">
              {TRANSITION_STYLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={transitionStyle === item.id}
                  className={transitionStyle === item.id ? "pill active" : "pill"}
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
          <h2 id="inspector-heading">Live DOM &amp; Meta Inspector</h2>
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

          <dl className="state-list">
            <div>
              <dt>mode</dt>
              <dd>
                <code>{mode}</code>
              </dd>
            </div>
            <div>
              <dt>resolvedMode</dt>
              <dd>
                <code>{resolvedMode}</code>
              </dd>
            </div>
            <div>
              <dt>systemMode</dt>
              <dd>
                <code>{systemMode ?? "undefined"}</code>
              </dd>
            </div>
            <div>
              <dt>theme</dt>
              <dd>
                <code>{theme}</code>
              </dd>
            </div>
          </dl>
        </section>

        {/* Native Controls Showcase */}
        <section className="card" aria-labelledby="native-heading">
          <h2 id="native-heading">Native Browser Controls</h2>
          <p className="card-desc">
            Unstyled native inputs adapt automatically via CSS <code>color-scheme</code> (including{" "}
            <code>color-scheme: light dark</code> in <code>system</code> mode).
          </p>

          <div className="native-grid">
            <label className="field">
              <span>Text input</span>
              <input type="text" defaultValue="@klhapp/theme" />
            </label>

            <label className="field">
              <span>Select (synced with mode)</span>
              <select
                value={mode}
                onChange={(e) =>
                  runUpdate(() => setMode(e.target.value as "light" | "dark" | "system"))
                }
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
                <option value="system">System</option>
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
              {copiedKey === activeSnippet.id ? "Copied ✓" : "Copy snippet"}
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
          FOUC script injected at build time via <code>@klhapp/theme/ssr</code> · View transitions
          via <code>@klhapp/theme/transition</code> · Theme color synced via{" "}
          <code>@klhapp/theme/meta</code>
        </p>
      </footer>
    </div>
  );
}

export default App;
