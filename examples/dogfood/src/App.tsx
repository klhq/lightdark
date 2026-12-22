import { useTheme } from "@klhapp/theme/react";

const MODES = ["light", "dark", "system"] as const;

function App() {
  const { mode, resolvedMode, systemMode, setMode, theme, themes, setTheme } = useTheme<
    "default" | "rose" | "ocean"
  >();

  return (
    <div className="container">
      <h1>@klhapp/theme dogfood</h1>

      <div className="card">
        <h2>Current state</h2>
        <table>
          <tbody>
            <tr><td>mode</td><td><code>{mode}</code></td></tr>
            <tr><td>resolvedMode</td><td><code>{resolvedMode}</code></td></tr>
            <tr><td>systemMode</td><td><code>{systemMode ?? "undefined"}</code></td></tr>
            <tr><td>theme</td><td><code>{theme}</code></td></tr>
            <tr><td>themes</td><td><code>{JSON.stringify(themes)}</code></td></tr>
          </tbody>
        </table>
      </div>

      <div className="card">
        <h2>Color mode (drives CSS color-scheme + .dark/.light)</h2>
        <div className="buttons">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={mode === m ? "active" : ""}
            >
              {m === "light" ? "☀️" : m === "dark" ? "🌙" : "💻"} {m}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Palette theme (data-theme, independent of mode)</h2>
        <div className="buttons">
          {themes.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={theme === t ? "active" : ""}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;
