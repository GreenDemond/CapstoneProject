import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildSite } from "../../scripts/build-site.mjs";

// The built copy is what goes on the server, and no other test runs it. This serves it the way a plain Apache does
// (no cache rules) and checks the app starts, that every file is asked for by its build id, and that the load guard
// (design/load-guard.md) says so when a file cannot be loaded.
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".png": "image/png", ".webmanifest": "application/manifest+json" };
let tmp;
let server;
let base;

test.beforeAll(async () => {
  tmp = mkdtempSync(path.join(tmpdir(), "built-site-"));
  const out = path.join(tmp, "site");
  buildSite(out);
  server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    const file = path.join(out, path.normalize(url.pathname === "/" ? "/index.html" : url.pathname));
    if (!file.startsWith(out + path.sep)) {
      res.writeHead(404).end("no");
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

test.afterAll(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(tmp, { recursive: true, force: true });
});

test("the built site starts, and every file of ours is asked for with the same build id", async ({ page }) => {
  const asked = [];
  const problems = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin === base && /\.(js|css)$/.test(url.pathname) && !url.pathname.includes("/vendor/")) asked.push(url);
  });
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await page.goto(`${base}/index.html`);
  await expect(page.locator("html")).toHaveAttribute("data-app-started", "yes");
  await expect(page.getByRole("heading", { name: "What's the assignment?" })).toBeVisible();
  await expect(page.locator("#tabbar")).toBeVisible();
  expect(problems).toEqual([]);
  expect(asked.length).toBeGreaterThan(40);
  const ids = new Set(asked.map((url) => url.searchParams.get("v")));
  expect(ids.size).toBe(1);
  expect([...ids][0]).toMatch(/^[0-9a-f]{10}$/);
  await expect(page.locator("#boot-problem")).toHaveCount(0);
});

test("a file that cannot be loaded gives a calm line, one automatic retry, then a Reload button and what happened", async ({ page }) => {
  await page.route("**/js/logic/chat.js*", (route) => route.abort());
  await page.goto(`${base}/index.html`);
  const box = page.locator("#boot-problem");
  await expect(box).toBeVisible();
  // After the one retry it stays, with a button and the browser's own words, and does not reload again.
  await expect(box.getByRole("button", { name: "Reload the page" })).toBeVisible({ timeout: 10000 });
  await expect(box).toContainText("The app didn't finish loading. Your saved steps are safe. Try again.");
  await expect(box.locator("summary")).toHaveText("What happened");
  await expect(page.locator("html")).not.toHaveAttribute("data-app-started", "yes");
  await page.waitForTimeout(2500);
  await expect(box.getByRole("button", { name: "Reload the page" })).toBeVisible(); // still there: no loop
});

test("a failed first load that works on the retry starts the app and forgets the retry", async ({ page }) => {
  let blocked = 1;
  await page.route("**/js/logic/chat.js*", (route) => {
    if (blocked > 0) {
      blocked -= 1;
      return route.abort();
    }
    return route.continue();
  });
  await page.goto(`${base}/index.html`);
  await expect(page.locator("html")).toHaveAttribute("data-app-started", "yes", { timeout: 10000 });
  await expect(page.locator("#boot-problem")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "What's the assignment?" })).toBeVisible();
  // The guard notices the app has started within a moment and forgets the retry.
  await expect.poll(() => page.evaluate(() => globalThis.sessionStorage.getItem("focusapp-boot-retry"))).toBeNull();
});

test("the built site carries the manifest and every icon it names, inside its own folder", async ({ page }) => {
  await page.goto(`${base}/index.html`);
  const found = await page.evaluate(async () => {
    const link = globalThis.document.querySelector('link[rel="manifest"]');
    const manifest = await (await fetch(link.href)).json();
    const base = new URL(link.href);
    const icons = [];
    for (const icon of manifest.icons) {
      const url = new URL(icon.src, base);
      icons.push({ url: url.href, status: (await fetch(url)).status });
    }
    const start = new URL(manifest.start_url, base).href;
    const scope = new URL(manifest.scope, base).href;
    return { name: manifest.name, icons, start, scope, page: globalThis.location.href };
  });
  expect(found.name).toBe("Ben's Steps");
  for (const icon of found.icons) expect(icon.status, icon.url).toBe(200);
  expect(found.start.startsWith(found.scope)).toBe(true);
  expect(found.scope).toBe(`${base}/`); // the app's own folder, wherever it is put on a server
  expect(await page.evaluate(async () => (await fetch("icons/apple-touch-icon.png")).status)).toBe(200);
});

