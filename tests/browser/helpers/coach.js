import { expect } from "@playwright/test";
import { standIn, openSettings, addOther } from "./ai.js";

// Shared by the coaching-move specs: a stand-in helper, own steps written and started, and the stand-in's log.
export const FIXED_QUESTION = "What is the very first small thing this step asks you to do?";

export async function withHelper(page, options = {}) {
  await standIn(page);
  await openSettings(page);
  await addOther(page);
  const seen = await standIn(page, options);
  await page.getByRole("button", { name: "Back" }).click();
  return seen;
}

// Writes the steps as own steps and starts them. Returns with the first step on the work screen.
export async function startOwn(page, steps = ["Read chapter 3 and note two events", "Write one line"]) {
  await page.getByRole("button", { name: "I'll write my steps" }).click();
  await page.getByLabel("Step 1", { exact: true }).fill(steps[0]);
  for (let i = 1; i < steps.length; i += 1) {
    await page.getByRole("button", { name: "Add a step" }).click();
    await page.getByLabel(`Step ${i + 1}`, { exact: true }).fill(steps[i]);
  }
  await page.getByRole("button", { name: "Done writing" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator(".current-step")).toBeVisible();
}

export const lastRequest = (seen) => JSON.parse(seen.chat.at(-1).body);
