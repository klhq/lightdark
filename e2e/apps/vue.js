import { createThemePlugin, useTheme } from "@klhapp/theme/vue";
import { createApp, h, watch } from "vue";
import { expose, host, label, next, record, THEMES } from "./shared.js";

const Toggle = {
  setup() {
    const { mode, resolvedMode, theme, setMode, setTheme } = useTheme();
    expose({ setMode, setTheme });
    watch(resolvedMode, record, { immediate: true });
    return () =>
      h(
        "button",
        { type: "button", title: mode.value, onClick: () => setMode(next(resolvedMode.value)) },
        label(mode.value, resolvedMode.value, theme.value),
      );
  },
};

createApp(Toggle)
  .use(createThemePlugin({ themes: THEMES }))
  .mount(host);
