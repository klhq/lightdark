import { createThemeStore } from "@klhapp/theme/svelte";
import { mount } from "svelte";
import { expose, host, THEMES } from "./shared.js";
import Toggle from "./ToggleRunes.svelte";

const theme = createThemeStore({ themes: THEMES });
expose(theme);
mount(Toggle, { target: host, props: { theme } });
