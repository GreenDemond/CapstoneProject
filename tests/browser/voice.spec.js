import { test, expect } from "@playwright/test";
import { openSettings } from "./helpers/ai.js";
import { startWork } from "./helpers/work.js";
import { openScreen } from "./helpers/nav.js";

// Read aloud and speak-to-type (design/voice.md). The test browser's own speech tools are replaced before the
// page loads by stand-ins, so no sound is made and no microphone is used. The stand-ins record what they are asked.
async function standIns(page) {
  await page.addInitScript(() => {
    globalThis.__recs = [];
    class FakeRecognition {
      constructor() {
        this.processLocally = false;
        this.started = false;
        this.stopped = false;
        globalThis.__recs.push(this);
      }
      start() { this.started = true; }
      stop() { this.stopped = true; setTimeout(() => this.onend && this.onend(), 0); }
      abort() { this.stop(); }
    }
    globalThis.SpeechRecognition = FakeRecognition;
    globalThis.webkitSpeechRecognition = FakeRecognition;
    const fake = {
      spoken: [],
      cancelled: 0,
      current: null,
      speak(u) { this.spoken.push({ text: u.text, rate: u.rate }); this.current = u; },
      cancel() { this.cancelled += 1; const u = this.current; this.current = null; if (u && u.onend) u.onend(); },
      getVoices() { return [{ name: "Test voice", lang: "en-US", voiceURI: "test-voice" }]; },
      addEventListener() {},
    };
    Object.defineProperty(globalThis, "speechSynthesis", { value: fake, configurable: true });
    globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  });
}

// Takes both tools away, whatever this browser has.
async function noTools(page) {
  await page.addInitScript(() => {
    for (const name of ["speechSynthesis", "SpeechSynthesisUtterance", "SpeechRecognition", "webkitSpeechRecognition"]) {
      Object.defineProperty(globalThis, name, { value: undefined, configurable: true, writable: true });
    }
  });
}

async function say(page, index, text) {
  await page.evaluate(({ i, t }) => {
    const rec = globalThis.__recs[i];
    rec.onresult({ resultIndex: 0, results: [Object.assign([{ transcript: t }], { isFinal: true })] });
  }, { i: index, t: text });
}

async function turnOn(page, { read = true, talk = true } = {}) {
  await openSettings(page);
  await expect(page.getByRole("heading", { name: "Voice" })).toBeVisible();
  if (read) await page.getByLabel("Read aloud").check();
  if (talk) await page.getByLabel("Talk", { exact: true }).check();
}

test("voice is off at first: no microphone and no Read this step", async ({ page }) => {
  await standIns(page);
  await startWork(page);
  await expect(page.getByRole("button", { name: "Microphone" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Read this step" })).toHaveCount(0);
});

test("speak to type: privacy line first, words go into the box, nothing is sent", async ({ page }) => {
  await standIns(page);
  await turnOn(page, { read: false });
  await expect(page.locator("#voice-privacy")).toContainText("speech service");
  await page.getByRole("button", { name: "Back to home" }).first().click();
  const box = page.getByLabel("Assignment text");
  await box.fill("Write a plan.");
  const mic = page.getByRole("button", { name: "Microphone" });
  await expect(mic).toBeVisible();

  await mic.click();
  await expect(page.locator(".voice-explain:visible")).toContainText("Your browser may send what you say to its speech service");
  expect(await page.evaluate(() => globalThis.__recs.length)).toBe(0); // the first press never turns the microphone on
  await page.getByRole("button", { name: "Okay" }).click();
  await expect(page.getByText("Ready. Press the microphone and talk.")).toBeVisible();

  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await expect(mic).toHaveText("Listening");
  expect(await page.evaluate(() => globalThis.__recs[0].started)).toBe(true);
  expect(await page.evaluate(() => globalThis.__recs[0].processLocally)).toBe(true); // asks for on-device where offered
  await say(page, 0, "read chapter three");
  await expect(box).toHaveValue("Write a plan. read chapter three");
  await mic.click(); // a second tap stops
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await expect(mic).toHaveText("Microphone");
  // The words are only in the box. Nothing was saved or started.
  await expect(page.getByRole("heading", { name: "Work" })).toHaveCount(0);

  // The explanation shows once.
  await mic.click();
  await expect(page.getByRole("button", { name: "Okay" })).toBeHidden();
  expect(await page.evaluate(() => globalThis.__recs.length)).toBe(2);
  expect(await page.evaluate(() => localStorage.getItem("focusapp.v1"))).not.toContain("read chapter three");
});

test("speak to type: keyboard, no permission, and a language the device cannot do alone", async ({ page }) => {
  await standIns(page);
  await turnOn(page, { read: false });
  await page.getByRole("button", { name: "Back to home" }).first().click();
  const mic = page.getByRole("button", { name: "Microphone" });
  await mic.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Not now" }).click();
  expect(await page.evaluate(() => globalThis.__recs.length)).toBe(0);
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Okay" }).click();

  await mic.focus();
  await page.keyboard.press("Space");
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  // The device cannot do this language alone, so the browser's own service is tried once.
  await page.evaluate(() => { const r = globalThis.__recs[0]; r.onerror({ error: "language-not-supported" }); r.onend(); });
  expect(await page.evaluate(() => globalThis.__recs.length)).toBe(2);
  expect(await page.evaluate(() => globalThis.__recs[1].processLocally)).toBe(false);
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  // Permission refused: a calm line, and typing still works.
  await page.evaluate(() => { const r = globalThis.__recs[1]; r.onerror({ error: "not-allowed" }); r.onend(); });
  await expect(page.getByText("The microphone is off for this page.")).toBeVisible();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
  await page.getByLabel("Assignment text").fill("Still typing");
  await expect(page.getByLabel("Assignment text")).toHaveValue("Still typing");
});

test("the microphone stops when the student leaves the screen", async ({ page }) => {
  await standIns(page);
  await turnOn(page, { read: false });
  await page.getByRole("button", { name: "Back to home" }).first().click();
  const mic = page.getByRole("button", { name: "Microphone" });
  await mic.click();
  await page.getByRole("button", { name: "Okay" }).click();
  await mic.click();
  await expect(mic).toHaveAttribute("aria-pressed", "true");
  await openScreen(page, "Settings");
  await expect.poll(() => page.evaluate(() => globalThis.__recs[0].stopped)).toBe(true);
  // Words that arrive late are not put anywhere, and the button is not left listening.
  await page.getByRole("button", { name: "Back to home" }).first().click();
  await expect(mic).toHaveAttribute("aria-pressed", "false");
});

test("read aloud: Read this step speaks on a tap, stops on a tap, and stops when the student leaves", async ({ page }) => {
  await standIns(page);
  await turnOn(page, { talk: false });
  await page.getByLabel("Speed").selectOption("slow");
  await startWork(page);
  expect(await page.evaluate(() => globalThis.speechSynthesis.spoken.length)).toBe(0); // never plays by itself
  const read = page.getByRole("button", { name: "Read this step" });
  await expect(page.getByRole("button", { name: "Microphone" })).toHaveCount(0);
  await read.click();
  await expect(page.getByRole("button", { name: "Stop reading" })).toBeVisible();
  const spoken = await page.evaluate(() => globalThis.speechSynthesis.spoken);
  expect(spoken).toHaveLength(1);
  expect(spoken[0].text).toBe(await page.locator(".current-step").innerText());
  expect(spoken[0].rate).toBe(0.8);
  await page.getByRole("button", { name: "Stop reading" }).click();
  await expect(read).toBeVisible();
  expect(await page.evaluate(() => globalThis.speechSynthesis.cancelled)).toBeGreaterThan(0);

  const before = await page.evaluate(() => globalThis.speechSynthesis.cancelled);
  await read.click();
  await expect(page.getByRole("button", { name: "Stop reading" })).toBeVisible();
  await page.getByRole("button", { name: "Back to home" }).click();
  expect(await page.evaluate(() => globalThis.speechSynthesis.cancelled)).toBeGreaterThan(before);
  expect(await page.evaluate(() => globalThis.speechSynthesis.current)).toBeNull();
});

test("the microphone also shows in Talk and in Park a thought when Talk is on", async ({ page }) => {
  await standIns(page);
  await turnOn(page, { read: false });
  await startWork(page);
  await page.getByRole("button", { name: "Park a thought" }).click();
  await expect(page.getByRole("button", { name: "Microphone" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Read this step" })).toHaveCount(0);
});

test("with the browser's speech tools missing, no voice button or setting shows", async ({ page }) => {
  await noTools(page);
  // Even a saved "on" shows nothing, because the browser cannot do it.
  await page.addInitScript(() => {
    localStorage.setItem("focusapp.v1", JSON.stringify({ schemaVersion: 1, voice: { readAloud: true, talk: true, micExplained: true, voice: "", speed: "normal" } }));
  });
  await startWork(page);
  await expect(page.getByRole("button", { name: "Read this step" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Microphone" })).toHaveCount(0);
  await page.getByRole("button", { name: "Park a thought" }).click();
  await expect(page.getByRole("button", { name: "Microphone" })).toHaveCount(0);
  await page.goto("/");
  await expect(page.getByLabel("Assignment text")).toBeVisible();
  await expect(page.getByRole("button", { name: "Microphone" })).toHaveCount(0);
  await openSettings(page);
  await expect(page.getByRole("heading", { name: "Voice" })).toHaveCount(0);
  await expect(page.getByLabel("Read aloud")).toHaveCount(0);
});
