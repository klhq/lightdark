// Builds one production page per framework version from the package's real `dist/` output.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { getThemeScript } from "../dist/ssr.js";
import { FRAMEWORKS } from "./frameworks.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "dist");
const themes = ["default", "rose"];

/** What a server would render from the default options. */
const SERVER_HTML = '<button type="button" title="system">system light default</button>';

const css = `
:root { color-scheme: light dark; --accent: light-dark(#2563eb, #60a5fa); }
[data-theme="rose"] { --accent: light-dark(#e11d48, #fb7185); }
body { margin: 0; min-height: 100vh; background: light-dark(#ffffff, #0b0f19); }
button { margin: 40px; padding: 20px; color: var(--accent); }
:root[data-vt="circle"]::view-transition-old(root),
:root[data-vt="circle"]::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
`;

const page = (id, { storage = "localStorage", markup = "" } = {}) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${id}</title>
<script>${getThemeScript({ themes, storage })}</script>
<style>${css}</style>
</head>
<body>
<div id="app">${markup}</div>
<script type="module" src="./${id}.js"></script>
</body>
</html>
`;

const svelte = (version) => ({
  name: "svelte",
  setup(b) {
    b.onLoad({ filter: /\.svelte$/ }, async ({ path }) => {
      const { compile } = await import(`${version}/compiler`);
      const { js } = compile(readFileSync(path, "utf8"), {
        filename: path,
        generate: version === "svelte-4" ? "dom" : "client",
      });
      return { contents: js.code, loader: "js" };
    });
  },
});

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await Promise.all(
  FRAMEWORKS.map(async ({ id, app, alias, hydrates }) => {
    await build({
      absWorkingDir: here,
      entryPoints: [join("apps", app)],
      outfile: join(out, `${id}.js`),
      bundle: true,
      minify: true,
      format: "esm",
      target: "es2020",
      conditions: ["browser", "production"],
      alias: {
        ...alias,
        "@klhapp/theme": "../dist/index.js",
        ...Object.fromEntries(
          ["react", "preact", "vue", "svelte", "solid", "transition"].map((name) => [
            `@klhapp/theme/${name}`,
            `../dist/${name}.js`,
          ]),
        ),
      },
      define: {
        "process.env.NODE_ENV": '"production"',
        __VUE_OPTIONS_API__: "true",
        __VUE_PROD_DEVTOOLS__: "false",
        __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
      },
      plugins: alias.svelte ? [svelte(alias.svelte)] : [],
      logLevel: "warning",
    });
    writeFileSync(join(out, `${id}.html`), page(id));
    if (hydrates) {
      writeFileSync(join(out, `${id}.hydrate.html`), page(id, { markup: SERVER_HTML }));
    }
  }),
);
writeFileSync(join(out, "vanilla.cookie.html"), page("vanilla", { storage: "cookie" }));
