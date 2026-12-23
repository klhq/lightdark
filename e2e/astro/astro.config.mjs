import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const dist = (file) => fileURLToPath(new URL(`../../dist/${file}`, import.meta.url));

export default defineConfig({
  base: "/astro",
  outDir: "../dist/astro",
  vite: {
    build: { cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"] },
    resolve: {
      alias: [
        { find: /^@klhapp\/theme\/astro$/, replacement: dist("astro.js") },
        { find: /^@klhapp\/theme$/, replacement: dist("index.js") },
      ],
    },
  },
});
