/**
 * Every framework version under test. `alias` points the bare imports, including the
 * ones inside `dist/`, at a specific installed version.
 */
export const FRAMEWORKS = [
  { id: "vanilla", app: "vanilla.js", alias: {} },
  {
    id: "react-18",
    app: "react.js",
    alias: { react: "react-18", "react-dom": "react-dom-18" },
    hydrates: true,
  },
  {
    id: "react-19",
    app: "react.js",
    alias: { react: "react-19", "react-dom": "react-dom-19" },
    hydrates: true,
  },
  { id: "preact-10", app: "preact.js", alias: { preact: "preact-10" }, hydrates: true },
  { id: "preact-11", app: "preact.js", alias: { preact: "preact-11" }, hydrates: true },
  { id: "vue-3.3", app: "vue.js", alias: { vue: "vue-3.3" } },
  { id: "vue-3.5", app: "vue.js", alias: { vue: "vue-3.5" } },
  { id: "svelte-4", app: "svelte-4.js", alias: { svelte: "svelte-4" } },
  { id: "svelte-5", app: "svelte-5.js", alias: { svelte: "svelte-5" } },
  { id: "solid-1", app: "solid-1.js", alias: { "solid-js": "solid-js-1" } },
  {
    id: "solid-2",
    app: "solid-2.js",
    alias: { "solid-js": "solid-js-2", "@solidjs/web": "@solidjs/web-2" },
  },
];
