import { test, expect } from "@playwright/test";
import { openScreen } from "./helpers/nav.js";

// "What the app remembers" shows every kind of line with who wrote it, a Delete on each line, and the Ratings group
// with "Clear my ratings" (design/memory-4-remembered.md).
const KEY = "focusapp.v1";
const iso = (n) => new Date(Date.UTC(2026, 10, 1, 0, 0, n)).toISOString();
const rawLine = (id, kind, text, source, tags = [], n = 1) => ({ id, kind, text, source, tags, date: iso(n) });

function seed(page, sections) {
  return page.evaluate(([key, add]) => {
    const data = JSON.parse(globalThis.localStorage.getItem(key) || '{"schemaVersion":1}');
    globalThis.localStorage.setItem(key, JSON.stringify({ ...data, schemaVersion: 1, ...add }));
  }, [KEY, sections]);
}
const learner = (page) => page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key) || "{}").learner ?? null, KEY);

const SECTIONS = {
  learner: {
    entries: [
      rawLine("p1", "pattern", "Starting with a timer helps", "confirmed", ["starting"], 1),
      rawLine("s1", "setting", "25 minutes: too long, 3 of 4 times", "app", ["time"], 2),
      rawLine("r1", "reflection", "What helped: reading first", "student", [], 3),
      rawLine("o1", "obstacle", "Phone kept buzzing", "student", [], 4),
      rawLine("f1", "feedback", "helped stuckQuestion", "student", [], 5),
      rawLine("f2", "feedback", "helped stuckQuestion", "student", [], 6),
      rawLine("f3", "feedback", "meh stuckQuestion", "student", [], 7),
      rawLine("f4", "feedback", "notthis chat", "student", [], 8),
    ],
  },
  courses: [{ label: "History", steps: ["Read the chapter", "Write notes"], on: iso(9) }],
};

async function openRemembered(page) {
  await openScreen(page, "What the app remembers");
  await expect(page.getByRole("heading", { name: "What the app remembers", level: 2 })).toBeVisible();
}

test("every kind has its place, with who wrote it, and the ratings show plain names and counts", async ({ page }) => {
  await page.goto("/");
  await seed(page, SECTIONS);
  await page.reload();
  await openRemembered(page);
  const body = page.locator("#looking-body");
  await expect(body).toContainText("The AI sees only a few of these lines at a time");
  await expect(page.getByRole("heading", { name: "Patterns" })).toBeVisible();
  await expect(body.locator("li", { hasText: "Starting with a timer helps" })).toContainText("You wrote this");
  await expect(body.locator("li", { hasText: "25 minutes: too long" })).toContainText("The app noted this");
  await expect(body.locator("li", { hasText: "What helped: reading first" })).toContainText("You wrote this");
  await expect(page.getByRole("heading", { name: "Things I told it" })).toBeVisible();
  await expect(body.locator("li", { hasText: "Phone kept buzzing" })).toContainText("You wrote this");
  await expect(body.locator("li", { hasText: "History: Read the chapter / Write notes" })).toContainText("The app noted this");
  await expect(page.getByRole("heading", { name: "Ratings" })).toBeVisible();
  await expect(body.locator("li", { hasText: "Stuck question: Helped 2, Meh 1, Not this 0" })).toHaveCount(1);
  await expect(body.locator("li", { hasText: "Talk replies: Helped 0, Meh 0, Not this 1" })).toHaveCount(1);
  await expect(body).not.toContainText("helped stuckQuestion"); // never the internal keys
});

test("deleting a record line removes it, remembers its id, and it stays gone after a refresh", async ({ page }) => {
  await page.goto("/");
  await seed(page, SECTIONS);
  await page.reload();
  await openRemembered(page);
  await page.locator("#looking-body li", { hasText: "Starting with a timer helps" }).getByRole("button", { name: /^Delete/ }).click();
  await expect(page.getByText("Deleted.")).toBeVisible();
  await expect(page.locator("#looking-body li", { hasText: "Starting with a timer helps" })).toHaveCount(0);
  const record = await learner(page);
  expect(record.entries.map((e) => e.id)).not.toContain("p1");
  expect(record.deleted).toEqual(["p1"]);
  await page.reload();
  await openRemembered(page);
  await expect(page.locator("#looking-body li", { hasText: "Starting with a timer helps" })).toHaveCount(0);
});

test("a note shows as one line; deleting it removes the note and its record line", async ({ page }) => {
  await page.goto("/");
  await openScreen(page, "My profile");
  await page.getByLabel("Note").fill("Noise at home");
  await page.getByRole("button", { name: "Add note" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved on this device.")).toBeVisible();
  await page.getByRole("button", { name: "Back to home" }).first().click();
  await openRemembered(page);
  const row = page.locator("#looking-body li", { hasText: "Noise at home" });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("You wrote this");
  await row.getByRole("button", { name: /^Delete/ }).click();
  await expect(row).toHaveCount(0);
  expect((await learner(page))?.entries ?? []).toHaveLength(0);
});

test("Clear my ratings asks first, removes only the ratings, and Delete all of this removes the rest", async ({ page }) => {
  await page.goto("/");
  await seed(page, SECTIONS);
  await page.reload();
  await openRemembered(page);
  await page.getByRole("button", { name: "Clear my ratings" }).click();
  await expect(page.getByText("Clear all your ratings?")).toBeVisible();
  await page.getByRole("button", { name: "No, keep them" }).click();
  expect((await learner(page)).entries.filter((e) => e.kind === "feedback")).toHaveLength(4);
  await page.getByRole("button", { name: "Clear my ratings" }).click();
  await page.getByRole("button", { name: "Yes, clear them" }).click();
  await expect(page.getByText("Deleted.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ratings" })).toHaveCount(0);
  expect((await learner(page)).entries.map((e) => e.kind).sort()).toEqual(["obstacle", "pattern", "reflection", "setting"]);
  await page.getByRole("button", { name: "Delete all of this" }).click();
  await page.getByRole("button", { name: /^Yes, delete it all/ }).click();
  await expect(page.getByText("Nothing yet. As you use the app, the things you save will show up here.")).toBeVisible();
  expect(await learner(page)).toBeNull();
});

test("awkward: a delete the browser cannot save leaves the line and says so; a damaged record shows nothing and does not crash", async ({ page }) => {
  await page.goto("/");
  await seed(page, SECTIONS);
  await page.reload();
  await openRemembered(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = function setItem() {
      throw new Error("full");
    };
  });
  await page.locator("#looking-body li", { hasText: "What helped: reading first" }).getByRole("button", { name: /^Delete/ }).click();
  await expect(page.getByText("That didn't delete. Try again.")).toBeVisible();
  await expect(page.locator("#looking-body li", { hasText: "What helped: reading first" })).toHaveCount(1);

  await page.reload();
  await seed(page, { learner: { entries: [null, 3, { id: "x", kind: "mood", text: "hm", source: "app", date: iso(1) }], deleted: "oops" }, courses: [] });
  await page.reload();
  await openRemembered(page);
  await expect(page.getByRole("heading", { name: "Ratings" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Patterns" })).toHaveCount(0);
});
