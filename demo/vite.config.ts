import { getThemeScript } from "@klhapp/theme/ssr";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

function injectThemeScript(): Plugin {
  const script = getThemeScript({
    defaultMode: "system",
    defaultTheme: "default",
  });

  return {
    name: "klhapp-theme-fouc-script",
    transformIndexHtml() {
      return [
        {
          tag: "script",
          children: script,
          injectTo: "head-prepend",
        },
      ];
    },
  };
}

export default defineConfig({
  base: process.env.BASE_URL ?? "/",
  resolve: {
    dedupe: ["react", "react-dom", "react/jsx-runtime"],
  },
  plugins: [react(), injectThemeScript()],
});
