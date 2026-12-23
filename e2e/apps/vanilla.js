import { createCookieStorageAdapter, createThemeManager } from "@klhapp/theme";
import { expose, host, label, next, record, THEMES } from "./shared.js";

const manager = createThemeManager({
  themes: THEMES,
  storage: location.pathname.includes("cookie") ? createCookieStorageAdapter() : undefined,
});
const button = document.createElement("button");
button.type = "button";
button.onclick = () => manager.setMode(next(manager.getSnapshot().resolvedMode));

let last;
function render() {
  const { mode, resolvedMode, theme } = manager.getSnapshot();
  button.title = mode;
  button.textContent = label(mode, resolvedMode, theme);
  if (resolvedMode !== last) record(resolvedMode);
  last = resolvedMode;
}
render();
manager.subscribe(render);
expose(manager);
host.append(button);
