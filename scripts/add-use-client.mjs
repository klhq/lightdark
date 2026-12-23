/**
 * Post-build script: prepends "use client"; to the React adapter dist files only.
 * The vanilla core (dist/index.js) stays framework-agnostic and directive-free.
 */

import { copyFileSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";

const DIRECTIVE = '"use client";\n';
const files = ["dist/react.js", "dist/react.cjs"];

for (const file of files) {
  const filePath = join(process.cwd(), file);
  const content = readFileSync(filePath, "utf-8");

  if (!content.startsWith('"use client"')) {
    writeFileSync(filePath, DIRECTIVE + content, "utf-8");
    console.log(`✓ Added "use client" to ${file}`);
  } else {
    console.log(`⚡ Already has "use client" in ${file}`);
  }
}

copyFileSync(join(process.cwd(), "src/tailwind.css"), join(process.cwd(), "dist/tailwind.css"));
console.log("✓ Copied src/tailwind.css to dist/tailwind.css");
