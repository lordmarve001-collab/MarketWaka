import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/postcss";
import postcss from "postcss";

const packageRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const inputPath = `${packageRoot}/src/tokens.css`;
const outputPath = `${packageRoot}/dist/tokens.css`;

const css = await readFile(inputPath, "utf8");
const result = await postcss([tailwindcss()]).process(css, {
  from: inputPath,
  to: outputPath,
});

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, result.css);
