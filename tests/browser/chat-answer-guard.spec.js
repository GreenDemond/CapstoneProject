import { test, expect } from "@playwright/test";
import { standIn, openSettings, addOther } from "./helpers/ai.js";
import { openScreen } from "./helpers/nav.js";

// Browser tests for the Talk answer guard (design/answer-guard-talk.md). A stand-in AI service answers.
const CHATS_KEY = "focusapp.v1.chats";
const HINTS_ONLY = "I can give hints, not the finished answer. What have you tried so far?";

async function openChat(page, options) {
  await standIn(page);
  await openSettings(page);
  await addOther(page);
  const seen = await standIn(page, options);
  await page.getByRole("button", { name: "Back" }).click();
  await openScreen(page, "Talk it through");
  await expect(page.getByRole("heading", { name: "Talk it through" })).toBeVisible();
  await page.getByRole("button", { name: "Essay" }).click();
  return seen;
}

async function say(page, text) {
  await page.getByLabel("Your message").fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

test("a finished-work reply is replaced by the hints-only line and is not saved", async ({ page }) => {
  await openChat(page, { content: "Here is your essay about rivers. Rivers are long and wet and important to people." });
  await say(page, "write my essay about rivers");
  await expect(page.getByText(HINTS_ONLY)).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Rivers are long");
  await expect(page.locator(".chat-ai")).toHaveCount(1); // only the opening question
  const stored = await page.evaluate((key) => globalThis.localStorage.getItem(key), CHATS_KEY);
  expect(stored ?? "").not.toContain("write my essay");
  expect(stored ?? "").not.toContain("Rivers are long");
  expect(stored ?? "").not.toContain("hints, not the finished");
  await page.reload();
  await openScreen(page, "Talk it through");
  await expect(page.locator("body")).not.toContainText("write my essay about rivers");
});

test("a normal hint is shown as it is", async ({ page }) => {
  await openChat(page, { content: "Look at the question again. Which word tells you what to do?" });
  await say(page, "help me start");
  await expect(page.locator(".chat-ai").last()).toContainText("Which word tells you what to do?");
  await expect(page.getByText(HINTS_ONLY)).toBeHidden();
});
