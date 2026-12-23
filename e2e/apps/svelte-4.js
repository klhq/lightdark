import { createThemeStore } from "@klhapp/theme/svelte";
import { expose, host, THEMES } from "./shared.js";
import Toggle from "./Toggle.svelte";

const theme = createThemeStore({ themes: THEMES });
expose(theme);
new Toggle({ target: host, props: { theme } });
