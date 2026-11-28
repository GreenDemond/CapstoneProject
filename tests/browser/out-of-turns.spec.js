import { test, expect } from "@playwright/test";
import { KEY, standIn, openSettings, addOther } from "./helpers/ai.js";
import { openScreen } from "./helpers/nav.js";

// The out-of-turns lines and the "What the service said" view (design/out-of-turns.md). Stand-in services only.
const BUSY = "This AI is busy. Wait a minute and try again.";
const OTHER_SERVICE = " If it keeps happening, try your other service.";

async function toChat(page) {
  await page.getByRole("button", { name: "Back" }).click();
  await openScreen(page, "Talk it through");
  await page.getByRole("button", { name: "Essay" }).click();
}
async function say(page, text) {
  await page.getByLabel("Your message").fill(text);
  await page.getByRole("button", { name: "Send", exact: true }).click();
}

test("Test it again on a 429: busy line, no 'other service' sentence with one helper, and the closed details show status and message", async ({ page }) => {
  await standIn(page);
  await openSettings(page);
  await addOther(page, { name: "Only" });
  await standIn(page, { chatStatus: 429, chatBody: { error: { message: "Please wait a minute." } } });
  await page.getByRole("button", { name: /^Manage/ }).click();
  await page.getByRole("button", { name: /^Test .* again/ }).click();
  const line = page.locator(".setup-message", { hasText: BUSY });
  await expect(line).toContainText(BUSY, { timeout: 15000 });
  await expect(line).not.toContainText("try your other service");
  await expect(line).not.toContainText(/too many|quota|credit/i);
  await expect(line.getByText("What the service said")).toBeVisible();
  const said = line.locator("details.service-said");
  await expect(said).toHaveCount(1);
  await expect(said).not.toHaveAttribute("open", "");
  await said.locator("summary").click();
  await expect(said).toContainText("Status: 429");
  await expect(said).toContainText("Message: Please wait a minute.");
  expect(await page.content()).not.toContain(KEY);
});

test("Test it again on a 429 with a second ready helper adds the other-service sentence", async ({ page }) => {
  await standIn(page);
  await openSettings(page);
  await addOther(page, { name: "First", model: "small-model" });
  await addOther(page, { name: "Second", model: "big-model" });
  await standIn(page, { chatStatus: 429, chatBody: "not json" });
  await page.getByRole("button", { name: /^Manage First/ }).click();
  await page.getByRole("button", { name: /^Test .* again/ }).click();
  const line = page.locator(".setup-message", { hasText: BUSY });
  await expect(line).toContainText(BUSY + OTHER_SERVICE, { timeout: 15000 });
  await line.locator("details summary").click();
  await expect(line.locator("details")).toContainText("Status: 429");
});

test("Talk: a 503 says the service had a problem; a 402 from a non-OpenRouter host says nothing about credit; the message comes back", async ({ page }) => {
  await standIn(page);
  await openSettings(page);
  await addOther(page, { name: "Only" });
  await standIn(page, { chatStatus: 503, chatBody: { error: { message: "<b>down</b>" } } });
  await toChat(page);
  await say(page, "hello");
  const status = page.locator("#chat-status");
  await expect(status).toContainText("The service had a problem. Try again in a moment.");
  await expect(page.getByLabel("Your message")).toHaveValue("hello");
  await status.locator("summary").click();
  await expect(status).toContainText("Message: <b>down</b>"); // plain text, not markup
  await expect(status.locator("b")).toHaveCount(0);

  await standIn(page, { chatStatus: 402, chatBody: {} });
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(status).toContainText("The service couldn't answer. Try again later.");
  await expect(status).not.toContainText("credit");
  await status.locator("summary").click();
  await expect(status).toContainText("(no message)");
});

test("Talk: a 429 with two ready helpers says busy plus the other service, never red, no counter", async ({ page }) => {
  await standIn(page);
  await openSettings(page);
  await addOther(page, { name: "First", model: "small-model" });
  await addOther(page, { name: "Second", model: "big-model" });
  await standIn(page, { chatStatus: 429, chatBody: { error: { message: "slow down" } } });
  await toChat(page);
  await say(page, "hello");
  const status = page.locator("#chat-status");
  await expect(status).toContainText(BUSY + OTHER_SERVICE);
  await expect(status).not.toContainText(/too many|\d+ (times|tries)/i);
});
