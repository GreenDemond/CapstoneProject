import { test, expect } from "@playwright/test";
import { KEY, standIn, openSettings, nextButton } from "./helpers/ai.js";
import { openScreen } from "./helpers/nav.js";

// Google Gemma quick setup (design/gemma-quick-setup.md). Stand-in only: no real key, and the Google link is never opened.
const CHAT_ADDRESS = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const GOOGLE = {
  host: "https://generativelanguage.googleapis.com",
  base: "/v1beta/openai",
  models: ["models/gemini-flash-lite-latest", "models/gemma-4-26b-a4b-it", "models/gemma-4-31b-it"],
};

async function choose(page, which) {
  await page.getByRole("button", { name: "Add an AI helper" }).click();
  await page.getByLabel(new RegExp(`^Google ${which}`)).check();
  await expect(page.getByLabel("Its web address")).toBeHidden();
  await nextButton(page).click();
}

async function finish(page, { key = null } = {}) {
  if (key === null) {
    await page.getByLabel("Your key").fill(KEY);
    await nextButton(page).click();
  } else {
    await page.getByRole("button", { name: `Use the same key as ${key}` }).click();
  }
  await expect(page.getByLabel("Pick an AI")).toBeVisible();
  await nextButton(page).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Done" }).click();
}

test("Gemma: no address to type, key step, starts on the Gemma model, and the chat goes to Google with minimal thinking", async ({ page }) => {
  const seen = await standIn(page, GOOGLE);
  await openSettings(page);
  await page.getByRole("button", { name: "Add an AI helper" }).click();
  await expect(page.getByLabel(/^Google Gemma/)).toBeVisible();
  await expect(page.getByText("Google's open AI model. Same Google key.")).toBeVisible();
  await page.getByLabel(/^Google Gemma/).check();
  await expect(page.getByLabel("Its web address")).toBeHidden();
  await nextButton(page).click();

  const steps = page.locator("#gemini-steps");
  await expect(steps.locator("ol > li")).toHaveCount(3);
  await expect(page.locator("#gemini-privacy")).toContainText("What you type goes to Google");
  await expect(page.locator("#gemini-blocked")).toContainText("If Google says no, that's okay.");
  await expect(page.locator("#key-reuse")).toHaveCount(0);

  await page.getByLabel("Your key").fill(KEY);
  await nextButton(page).click();
  await expect(page.getByLabel("Pick an AI")).toHaveValue("models/gemma-4-26b-a4b-it");
  await expect(page.getByLabel("Name this helper (optional)")).toHaveValue("Gemma");
  await nextButton(page).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".helper-card")).toContainText("Gemma");
  await expect(page.locator(".helper-card")).toContainText(/Ready/);

  await page.getByRole("button", { name: "Back to home" }).click();
  await openScreen(page, "Talk it through");
  await page.getByRole("button", { name: "Essay" }).click();
  await page.getByLabel("Your message").fill("how do I start");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("log", { name: "Chat" })).toContainText("ok");
  const last = seen.chat.at(-1);
  expect(last.auth).toBe(`Bearer ${KEY}`);
  const body = JSON.parse(last.body);
  expect(body.model).toBe("models/gemma-4-26b-a4b-it");
  expect(body.reasoning_effort).toBe("minimal");
  expect(Object.keys(body).filter((k) => /reason|think|template|extra/.test(k))).toEqual(["reasoning_effort"]);
  expect(seen.chat.every((c) => c.auth === `Bearer ${KEY}`)).toBe(true);
  expect(await page.content()).not.toContain(KEY);
});

test("Gemma: the helper has the same data as one added by hand", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await choose(page, "Gemma");
  await finish(page);
  await page.getByRole("button", { name: "Add an AI helper" }).click();
  await page.getByLabel(/^Another service/).check();
  await page.getByLabel("Its web address").fill("https://generativelanguage.googleapis.com/v1beta/openai");
  await nextButton(page).click();
  await page.getByRole("button", { name: "Use the same key as Gemma" }).click();
  await page.getByLabel("Pick an AI").selectOption("models/gemma-4-31b-it");
  await page.getByLabel("Name this helper (optional)").fill("By hand");
  await nextButton(page).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".helper-card")).toHaveCount(2);
  const services = await page.evaluate(() => JSON.parse(localStorage.getItem("focusapp.v1")).ai.services);
  const strip = (service) => Object.fromEntries(Object.entries(service).filter(([key]) => !["id", "label", "model"].includes(key)));
  const [quick, hand] = services.map(strip);
  expect(services.map((s) => s.model)).toEqual(["models/gemma-4-26b-a4b-it", "models/gemma-4-31b-it"]);
  expect(quick).toEqual(hand);
  expect(services[0].effort).toBe("minimal");
  expect(services[0].url).toBe(CHAT_ADDRESS);
});

test("Gemma: Gemini and Gemma coexist, the key can be reused, and Talk lists both", async ({ page }) => {
  const seen = await standIn(page, GOOGLE);
  await openSettings(page);
  await choose(page, "Gemini");
  await finish(page);
  await choose(page, "Gemma");
  // A key is saved at this address, so the get-a-key steps give way to the reuse button.
  await expect(page.getByRole("button", { name: "Use the same key as Gemini" })).toBeVisible();
  await expect(page.locator("#gemini-steps ol")).toHaveCount(0);
  await expect(page.locator("#gemini-privacy")).toBeVisible();
  await page.getByRole("button", { name: "Use the same key as Gemini" }).click();
  await expect(page.getByLabel("Pick an AI")).toHaveValue("models/gemma-4-26b-a4b-it");
  await expect(page.getByLabel("Name this helper (optional)")).toHaveValue("Gemma");
  await nextButton(page).click();
  await expect(page.getByRole("button", { name: "Done" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator(".helper-card")).toHaveCount(2);

  await page.getByRole("button", { name: "Back to home" }).click();
  await openScreen(page, "Talk it through");
  await page.getByRole("button", { name: "Essay" }).click();
  const menu = page.locator("#chat-helper");
  await expect(menu.locator("option")).toHaveText(["Gemini", "Gemma"]);
  await menu.selectOption({ label: "Gemma" });
  await page.getByLabel("Your message").fill("hello");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByRole("log", { name: "Chat" })).toContainText("ok");
  expect(JSON.parse(seen.chat.at(-1).body).model).toBe("models/gemma-4-26b-a4b-it");
  expect(seen.chat.some((c) => JSON.parse(c.body).model === "models/gemini-flash-lite-latest")).toBe(true);
  expect(await page.content()).not.toContain(KEY);
});

test("Gemma: the same AI twice at Google is refused, and a hand-typed Google address also starts on Gemma (changed 2026-11-28)", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await choose(page, "Gemma");
  await finish(page);
  await page.getByRole("button", { name: "Add an AI helper" }).click();
  await page.getByLabel(/^Google Gemma/).check();
  await nextButton(page).click();
  await page.getByRole("button", { name: "Use the same key as Gemma" }).click();
  await page.getByLabel("Name this helper (optional)").fill("Another");
  await nextButton(page).click();
  await expect(page.getByText("You already have a helper for that AI at that address.")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  await page.getByRole("button", { name: "Add an AI helper" }).click();
  await page.getByLabel(/^Another service/).check();
  await page.getByLabel("Its web address").fill("https://generativelanguage.googleapis.com/v1beta/openai");
  await nextButton(page).click();
  await page.getByRole("button", { name: "Use the same key as Gemma" }).click();
  await expect(page.getByLabel("Pick an AI")).toHaveValue("models/gemma-4-26b-a4b-it");
});

test("Gemma: Back and forth between Gemini and Gemma changes the automatic name and the AI", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await choose(page, "Gemini");
  await page.getByLabel("Your key").fill(KEY);
  await nextButton(page).click();
  await expect(page.getByLabel("Pick an AI")).toHaveValue("models/gemini-flash-lite-latest");
  await expect(page.getByLabel("Name this helper (optional)")).toHaveValue("Gemini");
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByLabel(/^Google Gemma/).check();
  await nextButton(page).click();
  // The key typed a moment ago is still held (same Google address), so there is nothing to type again.
  await expect(page.locator("#key-entered")).toBeVisible();
  await nextButton(page).click();
  await expect(page.getByLabel("Pick an AI")).toHaveValue("models/gemma-4-26b-a4b-it");
  await expect(page.getByLabel("Name this helper (optional)")).toHaveValue("Gemma");
});

test("Gemma: a wrong key gets the plain key message, and Cancel saves nothing", async ({ page }) => {
  await standIn(page, { ...GOOGLE, acceptKey: "some-other-key" });
  await openSettings(page);
  await choose(page, "Gemma");
  await page.getByLabel("Your key").fill(KEY);
  await nextButton(page).click();
  await nextButton(page).click();
  await expect(page.getByText("That key didn't work.")).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".helper-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.locator(".helper-card")).toHaveCount(0);
});

test("Gemma: keyboard only, all the way to Done", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await page.getByRole("button", { name: "Add an AI helper" }).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel(/^Google Gemma/).focus();
  await page.keyboard.press("Space");
  await expect(page.getByLabel(/^Google Gemma/)).toBeChecked();
  await nextButton(page).focus();
  await page.keyboard.press("Enter");
  await page.getByLabel("Your key").focus();
  await page.keyboard.type(KEY);
  await nextButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Pick an AI")).toBeVisible();
  await nextButton(page).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Done" })).toBeFocused({ timeout: 15000 });
  await page.keyboard.press("Enter");
  await expect(page.locator(".helper-card")).toContainText("Gemma");
});

test("Gemma: Manage shows Minimal and the hint", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await choose(page, "Gemma");
  await finish(page);
  await page.getByRole("button", { name: /^Manage/ }).click();
  await expect(page.getByLabel("How hard should the AI think?")).toHaveValue("minimal");
  await expect(page.getByText("Minimal asks Gemma to keep thinking off. None is sent as Minimal.")).toBeVisible();
  await expect(page.getByText("can't fully switch thinking off")).toHaveCount(0);
});

test("Gemma is listed before Gemini, and a Gemini helper's Manage note still says it can't switch thinking off", async ({ page }) => {
  await standIn(page, GOOGLE);
  await openSettings(page);
  await page.getByRole("button", { name: "Add an AI helper" }).click();
  const titles = await page.locator("fieldset.choices label").allTextContents();
  const order = titles.map((t) => (/Gemma/.test(t) ? "Gemma" : /Gemini/.test(t) ? "Gemini" : "other"));
  expect(order.indexOf("Gemma")).toBeGreaterThanOrEqual(0);
  expect(order.indexOf("Gemma")).toBeLessThan(order.indexOf("Gemini"));
  await page.getByRole("button", { name: "Cancel" }).click();

  await choose(page, "Gemini");
  await finish(page);
  await page.getByRole("button", { name: /^Manage/ }).click();
  await expect(page.getByText("Gemini can't fully switch thinking off. Minimal is the lowest, and None is sent as Minimal.")).toBeVisible();
});
