import { ThemeProvider, useTheme } from "@klhapp/theme/preact";
import { h, hydrate, render } from "preact";
import { useEffect } from "preact/hooks";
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

const app = h(ThemeProvider, { themes: THEMES }, h(Toggle));
(host.firstChild ? hydrate : render)(app, host);
