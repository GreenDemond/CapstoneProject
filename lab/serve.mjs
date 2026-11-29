// Throwaway server for the in-browser model test page. Not part of the shipped app.
// Serves lab/, js/ and tests/fixtures/ only. Listens on this computer only unless HOST is set.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PORT = Number(process.env.LAB_PORT) || 3100;
const HOST = process.env.HOST || "127.0.0.1";
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css" };
const FOLDERS = ["lab", "js", join("tests", "fixtures")];

createServer(async (req, res) => {
  let path;
  try {
    path = decodeURIComponent(new URL(req.url || "/", "http://x").pathname);
  } catch {
    res.writeHead(400).end("Bad request");
    return;
  }
  if (path === "/" || path === "/lab") {
    // Page files use relative addresses, so the page must live at /lab/.
    res.writeHead(302, { Location: "/lab/" }).end();
    return;
  }
  if (path === "/lab/") path = "/lab/index.html";
  const file = resolve(join(ROOT, normalize(path)));
  const allowed = FOLDERS.some((f) => file.startsWith(resolve(join(ROOT, f)) + sep));
  if (!allowed) {
    res.writeHead(404).end("Not found");
    return;
  }
  try {
    const body = await readFile(file);
    // These two headers let WebAssembly threads work for the wasm option.
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, HOST, () => console.log(`Lab page: http://${HOST}:${PORT}/`));
