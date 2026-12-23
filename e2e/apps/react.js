import { ThemeProvider, useTheme } from "@klhapp/theme/react";
import { createElement as h, StrictMode, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { expose, host, label, next, record, THEMES } from "./shared.js";

function Toggle() {
  const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();
  useEffect(() => expose({ setMode, setTheme }), [setMode, setTheme]);
  useEffect(() => record(resolvedMode), [resolvedMode]);
  return h(
    "button",
    { type: "button", title: mode, onClick: () => setMode(next(resolvedMode)) },
    label(mode, resolvedMode, theme),
  );
}

const app = h(StrictMode, null, h(ThemeProvider, { themes: THEMES }, h(Toggle)));
if (host.firstChild) {
  hydrateRoot(host, app, { onRecoverableError: (error) => console.error(error) });
} else {
  createRoot(host).render(app);
}
