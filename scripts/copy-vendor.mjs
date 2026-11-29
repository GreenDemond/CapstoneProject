// Copies the one third-party library the app may load (design/on-device-ai.md, T2 exception) from node_modules
// into js/vendor/transformers/, so it is served from our own server and never from a CDN.
// The ONNX Runtime files must be the build the library was made with: onnxruntime-web is pinned in package.json.
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "js", "vendor", "transformers");
// The glue file is renamed from .mjs to .js so any web server sends it as JavaScript.
const FILES = [
  ["node_modules/@huggingface/transformers/dist/transformers.min.js", "transformers.min.js"],
  ["node_modules/@huggingface/transformers/LICENSE", "LICENSE-transformers.txt"],
  ["node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs", "ort-wasm-simd-threaded.asyncify.js"],
  ["node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm", "ort-wasm-simd-threaded.asyncify.wasm"],
];

export function copyVendor() {
  const bundled = readFileSync(path.join(ROOT, FILES[0][0]), "utf8").match(/1\.\d+\.\d+-dev\.\d+-[0-9a-f]+/)?.[0];
  const pinned = JSON.parse(readFileSync(path.join(ROOT, "node_modules/onnxruntime-web/package.json"), "utf8")).version;
  if (bundled && bundled !== pinned) {
    throw new Error(`transformers.min.js was built with onnxruntime-web ${bundled}, but ${pinned} is installed. Pin ${bundled} in package.json.`);
  }
  mkdirSync(OUT, { recursive: true });
  for (const [from, to] of FILES) {
    const source = path.join(ROOT, from);
    if (!existsSync(source)) throw new Error(`Missing ${from}. Run npm install first.`);
    copyFileSync(source, path.join(OUT, to));
  }
  // onnxruntime-web ships no LICENSE file; its package.json says MIT. Record that beside the files.
  writeFileSync(path.join(OUT, "LICENSE-onnxruntime.txt"), `onnxruntime-web ${pinned}\nLicense: MIT (from its package.json)\nCopyright (c) Microsoft Corporation\nhttps://github.com/microsoft/onnxruntime/blob/main/LICENSE\n`);
  return [...FILES.map(([, to]) => to), "LICENSE-onnxruntime.txt"];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(`Copied ${copyVendor().length} files to js/vendor/transformers/.`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
