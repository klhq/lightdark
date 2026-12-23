import { ThemeProvider, useTheme } from "@klhapp/theme/solid";
import { insert, render } from "@solidjs/web";
import { createComponent, createEffect } from "solid-js";
import { expose, host, label, next, record, THEMES } from "./shared.js";

// Written without JSX so that the build needs no Babel step.
function Toggle() {
  const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();
  expose({ setMode, setTheme });
  createEffect(
    () => resolvedMode(),
    (value) => record(value),
  );
  const button = document.createElement("button");
  button.type = "button";
  button.onclick = () => setMode(next(resolvedMode()));
  createEffect(
    () => mode(),
    (value) => {
      button.title = value;
    },
  );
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
