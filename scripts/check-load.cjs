// Loads every built entrypoint with both `require` and `import`, and renders on the server.
// Plain CommonJS with no dependencies on test tools, so it runs on every supported Node.
const { exports: entries, name } = require("../package.json");

async function main() {
  let loaded = 0;
  for (const [subpath, target] of Object.entries(entries)) {
    if (!target.import) continue; // CSS
    const id = name + subpath.slice(1);
    const required = Object.keys(require(id)).sort().join();
    const imported = Object.keys(await import(id))
      .sort()
      .join();
    if (!required || required !== imported) {
      throw new Error(`${id}: CommonJS exports [${required}], ESM exports [${imported}]`);
    }
    loaded++;
  }

  const { createElement } = require("react");
  const { renderToString } = require("react-dom/server");
  const { ThemeProvider } = require("@klhapp/theme/react");
  const html = renderToString(createElement(ThemeProvider, null, "ok"));
  if (html !== "ok") throw new Error(`Unexpected server render: ${html}`);

  console.log(`${process.version} ${process.platform} ${process.arch}: ${loaded} entrypoints`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
