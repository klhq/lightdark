import { ThemeProvider, useTheme } from "@klhapp/theme/solid";
import { createComponent, createEffect } from "solid-js";
import { insert, render } from "solid-js/web";
import { expose, host, label, next, record, THEMES } from "./shared.js";

// Written without JSX so that the build needs no Babel step.
function Toggle() {
  const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();
  expose({ setMode, setTheme });
  createEffect(() => record(resolvedMode()));
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => setMode(next(resolvedMode()));
  createEffect(() => {
    button.title = mode();
  });
  insert(button, () => label(mode(), resolvedMode(), theme()));
  return button;
}

render(
  () =>
    createComponent(ThemeProvider, {
      themes: THEMES,
      get children() {
        return createComponent(Toggle, {});
      },
    }),
  host,
);
