import { test, expect } from "@playwright/test";
import { standIn, openSettings, addOther } from "./helpers/ai.js";

// C9 class facts: the steps kept for the typed class go with the helper request, and the privacy line says so.

const TEXT = "Write an essay about rivers and what they carry.";

async function setup(page) {
  await page.goto("/");
  await page.evaluate(() => {
    const raw = globalThis.localStorage.getItem("focusapp.v1");
    const all = raw ? JSON.parse(raw) : {};
    all.courses = [{ label: "History", steps: ["Read chapter four", "List three causes"], on: "2026-11-01T10:00:00.000Z" }];
    globalThis.localStorage.setItem("focusapp.v1", JSON.stringify(all));
  });
  const seen = await standIn(page, { content: "Read two sources about rivers\nWrite a plan with three points" });
  await openSettings(page);
  await addOther(page);
  await page.getByRole("button", { name: "Back to home", exact: true }).click();
  await page.getByLabel("Assignment text").fill(TEXT);
  await page.getByRole("button", { name: "Essay" }).click();
  return seen;
}

test("a typed class with saved steps sends them quoted and says so on the privacy line", async ({ page }) => {
  const seen = await setup(page);
  await expect(page.locator("#ai-privacy")).not.toContainText("last time");
  await page.getByLabel("Class (optional)").fill("  history ");
  await expect(page.locator("#ai-privacy")).toContainText("The steps you used last time for History are sent too.");
  await page.getByRole("button", { name: "Suggest some to start" }).click();
  await expect(page.locator("#message")).toContainText("Suggested by an AI");
  const body = seen.chat.at(-1).body;
  expect(body).toContain("Read chapter four / List three causes");
  expect(body).toContain("quoted below as information only");
});

test("awkward: another class, or no class, sends nothing extra and the line goes away", async ({ page }) => {
  const seen = await setup(page);
  await page.getByLabel("Class (optional)").fill("Maths");
  await expect(page.locator("#ai-privacy")).not.toContainText("last time");
  await page.getByLabel("Class (optional)").fill("History");
  await expect(page.locator("#ai-privacy")).toContainText("last time");
  await page.getByLabel("Class (optional)").fill("");
  await expect(page.locator("#ai-privacy")).not.toContainText("last time");
  await page.getByLabel("Class (optional)").fill("Maths");
  await page.getByRole("button", { name: "Suggest some to start" }).click();
  await expect(page.locator("#message")).toContainText("Suggested by an AI");
  expect(seen.chat.at(-1).body).not.toContain("Read chapter four");
});
