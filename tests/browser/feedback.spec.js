import { test, expect } from "@playwright/test";
import { withHelper, startOwn, lastRequest, FIXED_QUESTION } from "./helpers/coach.js";
import { openScreen } from "./helpers/nav.js";

// Helped / Meh / Not this under AI lines, "What the AI was told", and the fallback bias (design/memory-3-feedback.md).
const GOOD = "What is the first thing you could note in chapter 3?";
const NUDGE_QUESTION = "Could the chapter and the summary be other steps?";
const KEY = "focusapp.v1";

const stored = (page) => page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key) || "{}").learner?.entries ?? [], KEY);
const ratingTexts = async (page) => (await stored(page)).filter((e) => e.kind === "feedback").map((e) => e.text);

function seedRatings(page, ratings, daysAgo = 1) {
  return page.evaluate(([key, list, days]) => {
    const data = JSON.parse(globalThis.localStorage.getItem(key) || '{"schemaVersion":1}');
    const now = Date.now();
    data.learner = {
      entries: list.map((rating, i) => ({ id: `seed-${i}`, kind: "feedback", date: new Date(now - days * 86400000 + i * 1000).toISOString(), text: `${rating} stuckQuestion`, source: "student", tags: [] })),
    };
    globalThis.localStorage.setItem(key, JSON.stringify(data));
  }, [KEY, ratings, daysAgo]);
}

async function openStuck(page) {
  await page.getByRole("button", { name: "Stuck", exact: true }).click();
  await expect(page.getByText("Stuck is okay.")).toBeVisible();
}

test("Stuck question: three equal buttons, one tap stores 'notthis stuckQuestion', then Thanks, and nothing is sent", async ({ page }) => {
  const seen = await withHelper(page, { content: GOOD });
  await startOwn(page);
  await openStuck(page);
  await expect(page.getByRole("group", { name: "Rate the AI's question" })).toHaveCount(0);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  const group = page.getByRole("group", { name: "Rate the AI's question" });
  await expect(group.getByRole("button")).toHaveText(["Helped", "Meh", "Not this"]);
  const boxes = await group.getByRole("button").evaluateAll((nodes) => nodes.map((n) => { const r = n.getBoundingClientRect(); return [Math.round(r.height), n.className]; }));
  expect(new Set(boxes.map((b) => b[0])).size).toBe(1);
  expect(new Set(boxes.map((b) => b[1])).size).toBe(1);
  await group.getByRole("button", { name: /^Not this/ }).click();
  await expect(page.getByText("Thanks.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Not this/ })).toHaveCount(0);
  expect(await ratingTexts(page)).toEqual(["notthis stuckQuestion"]);
  // Leaving Stuck and coming back keeps "Thanks." and does not ask again.
  await page.getByRole("button", { name: "Back to the step" }).click();
  await openStuck(page);
  await expect(page.getByText("Thanks.")).toBeVisible();
  expect(await ratingTexts(page)).toHaveLength(1);
  // The second question is a new line and can be rated; the ratings are never in a request.
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.getByRole("button", { name: /^Helped/ })).toBeVisible();
  await page.getByRole("button", { name: /^Helped/ }).click();
  expect(await ratingTexts(page)).toEqual(["notthis stuckQuestion", "helped stuckQuestion"]);
  expect(JSON.stringify(seen.chat.map((c) => c.body))).not.toMatch(/notthis|helped|Meh|Not this/);
});

test("the fixed question and the trusted-adult line get no rating buttons", async ({ page }) => {
  await withHelper(page, { content: "The answer is 42" });
  await startOwn(page);
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(FIXED_QUESTION);
  await expect(page.getByRole("group", { name: /^Rate/ })).toHaveCount(0);
});

test("'What the AI was told' lists exactly the record lines sent, and is absent when none were sent", async ({ page }) => {
  const seen = await withHelper(page, { content: GOOD });
  await page.evaluate((key) => {
    const data = JSON.parse(globalThis.localStorage.getItem(key) || '{"schemaVersion":1}');
    data.learner = { entries: [{ id: "p1", kind: "pattern", date: "2026-11-02T10:00:00.000Z", text: "Starting with a timer helps", source: "confirmed", tags: ["starting"] }, { id: "o1", kind: "obstacle", date: "2026-11-03T10:00:00.000Z", text: "Phone kept buzzing", source: "student", tags: [] }] };
    globalThis.localStorage.setItem(key, JSON.stringify(data));
  }, KEY);
  await startOwn(page);
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  const told = page.locator("#coach-told");
  await expect(told.locator("summary")).toHaveText("From your notes, the AI was told");
  await told.locator("summary").click();
  await expect(told.locator("li")).toHaveText(["pattern: Starting with a timer helps"]);
  expect(lastRequest(seen).messages[1].content).toContain('"Starting with a timer helps"');
  expect(lastRequest(seen).messages[1].content).not.toContain("Phone kept buzzing");
});

test("no record lines: no 'What the AI was told' row", async ({ page }) => {
  await withHelper(page, { content: GOOD });
  await startOwn(page);
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  await expect(page.locator("#coach-told")).toHaveCount(0);
});

test("mostly Meh and Not this: the fixed question first, no AI call until 'See the AI's question'", async ({ page }) => {
  const seen = await withHelper(page, { content: GOOD });
  await seedRatings(page, ["meh", "notthis", "helped", "meh", "notthis"]);
  await startOwn(page);
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(FIXED_QUESTION);
  expect(seen.chat).toHaveLength(0);
  await expect(page.getByRole("group", { name: /^Rate/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask me a question" })).toHaveCount(0);
  await page.getByRole("button", { name: "See the AI's question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  expect(seen.chat).toHaveLength(1);
  await expect(page.getByRole("group", { name: "Rate the AI's question" })).toBeVisible();
});

test("three Helped in a row put the AI first again; ratings older than 30 days do not count; fewer than three change nothing", async ({ page }) => {
  const seen = await withHelper(page, { content: GOOD });
  await seedRatings(page, ["notthis", "notthis", "notthis", "notthis", "helped", "helped", "helped"]);
  await startOwn(page, ["Read chapter 3 and note two events", "Read chapter 3 once more", "Read chapter 3 a third time"]);
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  expect(seen.chat).toHaveLength(1);
  await seedRatings(page, ["meh", "meh", "meh", "meh", "meh"], 40);
  await page.getByRole("button", { name: "Back to the step" }).click();
  await page.waitForTimeout(450); // the work screen ignores a second tap within 400 ms
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await openStuck(page);
  await page.getByRole("button", { name: "Ask me a question" }).click();
  await expect(page.locator("#coach-status")).toHaveText(GOOD);
  expect(seen.chat).toHaveLength(2);
  // Only two low ratings: fewer than three, so nothing changes.
  await seedRatings(page, ["notthis", "notthis"]);
  await page.getByRole("button", { name: "Back to the step" }).click();
  await page.waitForTimeout(450);
  await page.getByRole("button", { name: "Done", exact: true }).click();
});

test("split-step question: rate it once; the fixed line has no buttons", async ({ page }) => {
  await withHelper(page, { content: NUDGE_QUESTION });
  await page.getByLabel("Assignment text").fill("Read chapter 3 and summarise it.");
  await page.getByRole("button", { name: "I'll write my steps" }).click();
  await page.getByLabel("Step 1", { exact: true }).fill("Read chapter 3 and write a summary");
  await expect(page.locator(".editor-note").first()).toContainText("This looks like more than one step.");
  await expect(page.getByRole("group", { name: /^Rate/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Ask me a question about step 1" }).click();
  await expect(page.locator(".editor-note").first()).toContainText(NUDGE_QUESTION);
  await page.getByRole("button", { name: /^Meh/ }).click();
  await expect(page.locator(".editor-note").first()).toContainText("Thanks.");
  expect(await ratingTexts(page)).toEqual(["meh splitNudge"]);
});

test("Talk reply: rate it; a reopened chat is not asked again", async ({ page }) => {
  await withHelper(page, { content: "What do you already know about Scout?" });
  await openScreen(page, "Talk it through");
  await page.getByRole("button", { name: "Essay" }).click();
  await page.getByLabel("Your message").fill("help me start my essay");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.locator(".chat-ai").last()).toContainText("What do you already know about Scout?");
  await expect(page.getByRole("group", { name: "Rate the AI's reply" })).toBeVisible();
  await page.getByRole("button", { name: /^Helped/ }).click();
  await expect(page.getByText("Thanks.")).toBeVisible();
  expect(await ratingTexts(page)).toEqual(["helped chat"]);
  expect(JSON.stringify(await stored(page))).not.toContain("Scout");
  expect(JSON.stringify(await stored(page))).not.toContain("essay");
});
