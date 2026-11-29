import { test, expect } from "@playwright/test";
import { openScreen } from "./helpers/nav.js";
import { startWork } from "./helpers/work.js";

// "How I like to work" answers are saved on the device and listed in What the app remembers (design/intake-saved.md).
const KEY = "focusapp.v1";
const savedIntake = (page) => page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key) || "{}").intake ?? null, KEY);

test("answers survive a refresh, are listed, and Delete removes them", async ({ page }) => {
  await page.goto("/");
  await openScreen(page, "How I like to work");
  await expect(page.getByText("saved on this device only")).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Quiet", exact: true }).click();
  await page.getByRole("button", { name: "Longer (about 25 minutes)" }).click();
  await page.getByRole("button", { name: "Not sure", exact: true }).click();
  await page.getByRole("button", { name: "Just starting" }).click();
  expect(await savedIntake(page)).toEqual({ sound: "quiet", block: "long", pull: "unsure", restart: "just-start" });

  await page.reload();
  await openScreen(page, "How I like to work");
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: "Quiet", exact: true }).click(); // re-answering still works
  expect(await savedIntake(page)).toMatchObject({ block: "long" });

  await page.getByRole("tab", { name: "Today", exact: true }).click();
  await openScreen(page, "What the app remembers");
  await expect(page.getByRole("heading", { name: "How I like to work" })).toBeVisible();
  const row = page.locator("#looking-body li", { hasText: "Work block to try first: Longer (about 25 minutes)" });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: /^Delete/ }).click();
  await expect(page.getByText("Deleted.")).toBeVisible();
  expect(await savedIntake(page)).not.toHaveProperty("block");

  await page.getByRole("button", { name: "Delete all of this" }).click();
  await page.getByRole("button", { name: /^Yes/ }).click();
  expect(await savedIntake(page)).toBeNull();
});

test("awkward: damaged saved answers load as no answers", async ({ page }) => {
  await page.goto("/");
  await page.evaluate((key) => globalThis.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, intake: { block: 7, sound: "loud", x: [] } })), KEY);
  await page.reload();
  await openScreen(page, "What the app remembers");
  await expect(page.getByText("Nothing yet.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "How I like to work" })).toHaveCount(0);
});

const seed = (page, data) => page.addInitScript(([key, value]) => {
  if (!globalThis.localStorage.getItem(key)) globalThis.localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, ...value }));
}, [KEY, data]);

test("the countdown starts at the intake pick, the student can still change it, and learned answers win", async ({ page }) => {
  await seed(page, { intake: { block: "long" } });
  await startWork(page);
  await page.getByLabel("Show a countdown").check();
  await expect(page.locator(".ring-time")).toHaveText("25:00");
  await page.getByRole("button", { name: "12 minutes" }).click();
  await expect(page.locator(".ring-time")).toHaveText("12:00");
});

test("learned answers beat the intake pick", async ({ page }) => {
  const day = 86400000;
  const blocks = [1, 2, 3].map((n) => ({ minutes: 25, answer: "shorter", on: new Date(Date.now() - n * day).toISOString() }));
  await seed(page, { intake: { block: "long" }, blocks });
  await startWork(page);
  await page.getByLabel("Show a countdown").check();
  await expect(page.locator(".ring-time")).not.toHaveText("25:00");
});
