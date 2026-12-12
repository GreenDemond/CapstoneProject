import { test, expect } from "@playwright/test";
import { openScreen } from "./helpers/nav.js";

// Save a copy -> Delete everything -> Load a copy brings a student's data back (design/keep-data-safe.md). This is the
// path a student uses to move to a new device or recover after a browser clears its storage. It uses the real file:
// the saved copy is read from the download and handed to Load a copy.
test("a copy made, then loaded after Delete everything, brings back the steps in progress, a profile goal, and a class's kept steps", async ({ page }) => {
  await page.goto("/");
  // Make something to save: a goal, and an assignment started with a class.
  await openScreen(page, "My profile");
  await page.locator("#goal-today").fill("Finish the essay");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Back to home" }).first().click();
  await page.getByLabel("Class (optional)").fill("History");
  await page.getByLabel("Assignment text").fill("Read chapter 3 and make notes.");
  await page.getByRole("button", { name: "Reading" }).click();
  await page.getByRole("button", { name: "Suggest some to start" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText("Step 1 of")).toBeVisible();
  await page.getByRole("button", { name: "Back to home" }).first().click(); // the tab bar is hidden on the work screen
  // A class's steps are kept when an assignment for it is finished; put one in as if it had been.
  await page.evaluate(() => {
    const all = JSON.parse(globalThis.localStorage.getItem("focusapp.v1"));
    all.courses = [{ label: "Maths", steps: ["Do problem one", "Check it"], on: "2026-11-01T10:00:00.000Z" }];
    globalThis.localStorage.setItem("focusapp.v1", JSON.stringify(all));
  });

  // Save a copy: catch the download and read its text.
  await openScreen(page, "Me and my data");
  const download = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save a copy of my data" }).click(),
  ]).then(([d]) => d);
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const copyText = Buffer.concat(chunks).toString("utf8");
  expect(copyText).toContain("Finish the essay");
  expect(copyText).toContain("History"); // the class on the steps being worked on
  expect(copyText).toContain("Do problem one"); // the steps kept for Maths

  // Delete everything.
  await page.getByRole("button", { name: "Delete everything" }).click();
  await page.getByRole("button", { name: "Yes, delete everything" }).click();
  await expect(page.getByText("Everything is deleted from this device.")).toBeVisible();
  const empty = await page.evaluate(() => globalThis.localStorage.getItem("focusapp.v1"));
  expect(empty).toBeNull();

  // Load the copy back.
  await openScreen(page, "Me and my data");
  await page.getByLabel("Choose a copy to load").setInputFiles({ name: "focus-app-copy.json", mimeType: "application/json", buffer: Buffer.from(copyText) });
  await expect(page.getByText("This copy has:")).toBeVisible();
  await expect(page.getByText("1 class with the steps I used")).toBeVisible();
  await page.getByRole("button", { name: "Yes, replace what is saved" }).click();

  // Everything is back.
  await openScreen(page, "My profile");
  await expect(page.locator("#goal-today")).toHaveValue("Finish the essay");
  await page.getByRole("button", { name: "Back to home" }).first().click();
  await expect(page.getByText("Pick up where you left off.")).toBeVisible(); // the steps being worked on are back
  await page.getByRole("button", { name: "New assignment" }).click();
  await page.getByLabel("Class (optional)").fill("maths");
  await expect(page.getByRole("button", { name: "Use my Maths steps from last time" })).toBeVisible();
});
