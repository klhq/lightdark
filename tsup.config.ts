import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    react: "src/react/index.ts",
    "react-script": "src/react/script.ts",
    meta: "src/meta/index.ts",
    ssr: "src/ssr/index.ts",
    astro: "src/astro/index.ts",
    svelte: "src/svelte/index.ts",
    vue: "src/vue/index.ts",
    solid: "src/solid/index.ts",
    preact: "src/preact/index.ts",
    transition: "src/transition/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  splitting: false,
  sourcemap: false,
  clean: true,
  treeshake: true,
  minify: true,
  external: ["react", "react-dom", "vue", "solid-js", "preact", "preact/hooks"],
});
