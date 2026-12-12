import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { keepLine, describeDevice, installAdvice, showHomeHint, askAutomatically, HOME_HINT_LINE } from "../../js/logic/keep-data.js";
import { buildBackup, parseBackup, describeBackup } from "../../js/logic/backup.js";
import { loadForBackup, importSections, loadInstallHintHidden, saveInstallHintHidden, saveCourses, saveLearner, loadCourses, loadLearner, saveAiSettings, loadAiSettings, saveVoice, loadVoice, saveDeviceAi, loadDeviceAi } from "../../js/storage.js";
import { addEntry, emptyRecord } from "../../js/logic/learner-record.js";

const ROOT = path.resolve(import.meta.dirname, "../..");
const IPHONE_SAFARI = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.0.0 Mobile/15E148 Safari/604.1";
const IPAD_AS_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const FIREFOX = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:127.0) Gecko/20100101 Firefox/127.0";
const MAC_SAFARI = IPAD_AS_MAC;

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    get length() { return data.size; },
    key: (i) => [...data.keys()][i] ?? null,
  };
}

test("what the browser says about keeping data: one calm line for each answer, nothing alarming", () => {
  assert.match(keepLine("kept"), /agreed to keep your steps and answers/);
  assert.match(keepLine("not-kept"), /hasn't agreed to keep.*yet/);
  assert.match(keepLine("unknown"), /can't say/);
  assert.match(keepLine("anything else"), /can't say/);
  for (const state of ["kept", "not-kept", "unknown"]) {
    assert.doesNotMatch(keepLine(state), /lose|lost|danger|warning|urgent|!/i);
  }
});

test("device kind: Safari on an iPhone or iPad is told apart from other browsers", () => {
  assert.deepEqual(describeDevice({ userAgent: IPHONE_SAFARI }), { ios: true, firefox: false, safariIos: true, standalone: false });
  assert.equal(describeDevice({ userAgent: IPHONE_CHROME }).safariIos, false);
  assert.equal(describeDevice({ userAgent: IPHONE_CHROME }).ios, true);
  assert.equal(describeDevice({ userAgent: IPAD_AS_MAC, touchPoints: 5 }).safariIos, true); // an iPad that says it is a Mac
  assert.equal(describeDevice({ userAgent: MAC_SAFARI, touchPoints: 0 }).ios, false); // a real Mac
  assert.equal(describeDevice({ userAgent: ANDROID_CHROME }).ios, false);
  assert.equal(describeDevice({ userAgent: FIREFOX }).firefox, true);
  assert.equal(describeDevice({ userAgent: IPHONE_SAFARI, standalone: true }).standalone, true);
  assert.equal(describeDevice({ userAgent: IPHONE_SAFARI, standalone: "yes" }).standalone, false); // only exactly true counts
  assert.deepEqual(describeDevice(), { ios: false, firefox: false, safariIos: false, standalone: false });
});

test("install advice: the browser's own offer wins, Safari gets the Share steps, an installed app says so", () => {
  const safari = describeDevice({ userAgent: IPHONE_SAFARI });
  assert.equal(installAdvice(safari, false).action, "none");
  assert.match(installAdvice(safari, false).line, /Share button in Safari, then Add to Home Screen/);
  assert.match(installAdvice(safari, false).line, /after a week away/);
  const chromeOnIos = describeDevice({ userAgent: IPHONE_CHROME });
  assert.match(installAdvice(chromeOnIos, false).line, /open this page in Safari/);
  const android = describeDevice({ userAgent: ANDROID_CHROME });
  assert.equal(installAdvice(android, true).action, "install");
  assert.match(installAdvice(android, true).line, /add this app to your home screen/);
  assert.match(installAdvice(android, false).line, /menu may have an option/);
  const installed = describeDevice({ userAgent: IPHONE_SAFARI, standalone: true });
  assert.deepEqual(installAdvice(installed, true), { line: "This app is on your home screen.", action: "none" });
});

test("the Today note shows only in Safari on iOS, when not installed and not hidden", () => {
  const safari = describeDevice({ userAgent: IPHONE_SAFARI });
  assert.equal(showHomeHint(safari, false), true);
  assert.equal(showHomeHint(safari, true), false);
  assert.equal(showHomeHint(describeDevice({ userAgent: IPHONE_SAFARI, standalone: true }), false), false);
  assert.equal(showHomeHint(describeDevice({ userAgent: IPHONE_CHROME }), false), false);
  assert.equal(showHomeHint(describeDevice({ userAgent: ANDROID_CHROME }), false), false);
  assert.equal(showHomeHint(describeDevice({ userAgent: FIREFOX }), false), false);
  assert.doesNotMatch(HOME_HINT_LINE, /lose|lost|!/i);
});

test("the quiet ask is made everywhere except Firefox, which shows a popup for it", () => {
  assert.equal(askAutomatically(describeDevice({ userAgent: FIREFOX })), false);
  assert.equal(askAutomatically(describeDevice({ userAgent: ANDROID_CHROME })), true);
  assert.equal(askAutomatically(describeDevice({ userAgent: IPHONE_SAFARI })), true);
});

test("the hidden Today note is remembered, only true counts, and bad data loads as not hidden", () => {
  const storage = memoryStorage();
  assert.equal(loadInstallHintHidden(storage), false);
  assert.equal(saveInstallHintHidden(true, storage), true);
  assert.equal(loadInstallHintHidden(storage), true);
  assert.equal(saveInstallHintHidden(false, storage), true);
  assert.equal(loadInstallHintHidden(storage), false);
  storage.setItem("focusapp.v1", JSON.stringify({ schemaVersion: 1, installHint: { hidden: "yes" } }));
  assert.equal(loadInstallHintHidden(storage), false);
  assert.equal(loadInstallHintHidden(null), false);
});

// ---------- Save a copy is complete ----------

test("a saved copy carries the class steps and the short lines the app kept, and loading it brings them back", () => {
  const from = memoryStorage();
  saveCourses([{ label: "History", steps: ["Read chapter four", "List three causes"], on: "2026-11-01T10:00:00.000Z" }], from);
  let record = emptyRecord();
  record = addEntry(record, { id: "note-1", kind: "obstacle", text: "Starting is the hard part", source: "student", date: "2026-11-02T10:00:00.000Z" });
  assert.equal(saveLearner(record, from), true);
  const copy = buildBackup(loadForBackup(from), { nowIso: "2026-11-03T10:00:00.000Z" });
  assert.equal(copy.data.courses.length, 1);
  assert.equal(copy.data.learner.entries.length, 1);

  const parsed = parseBackup(JSON.stringify(copy));
  assert.equal(parsed.ok, true);
  assert.ok(parsed.lines.includes("1 class with the steps I used"));
  assert.ok(parsed.lines.includes("1 short line the app kept about how I work"));

  const to = memoryStorage();
  assert.equal(importSections(parsed.sections, parsed.chats, to), true);
  assert.deepEqual(loadCourses(to), loadCourses(from));
  assert.deepEqual(loadLearner(to).entries.map((e) => e.text), ["Starting is the hard part"]);
});

test("a copy with a damaged class list or record is refused, and an empty record is left out", () => {
  const base = { app: "focus-app-copy", fileVersion: 1, savedOn: "2026-11-03T10:00:00.000Z" };
  assert.equal(parseBackup(JSON.stringify({ ...base, data: { learner: "x" } })).ok, false);
  assert.equal(parseBackup(JSON.stringify({ ...base, data: { courses: "x" } })).ok, false);
  const junk = parseBackup(JSON.stringify({ ...base, data: { courses: [{ label: "", steps: [] }, 4], learner: { entries: [{ kind: "nope", text: "x" }] }, about: { how: "kept", example: "" } } }));
  assert.equal(junk.ok, true);
  assert.equal(junk.sections.courses, null);
  assert.equal(junk.sections.learner, null);
  assert.equal(buildBackup({ courses: [], learner: emptyRecord() }).data.courses, undefined);
  assert.equal(buildBackup({ courses: [], learner: emptyRecord() }).data.learner, undefined);
  assert.ok(describeBackup({ courses: [{ label: "A", steps: ["x"] }], learner: null }).includes("1 class with the steps I used"));
});

test("loading a copy keeps this device's own settings: AI helpers, voice, the AI on this device, the goal switches", () => {
  const storage = memoryStorage();
  assert.equal(saveAiSettings({ services: [{ id: "a", label: "Helper", url: "https://ai.example.test/v1/chat/completions", model: "m", checked: true, keyReady: true, keyHint: "1234" }], chosenId: "a" }, storage), true);
  assert.equal(saveVoice({ readAloud: true, talk: true, micExplained: true, voice: "", speed: "normal" }, storage), true);
  assert.equal(saveDeviceAi(true, storage), true);
  saveInstallHintHidden(true, storage);
  storage.setItem("focusapp.v1", JSON.stringify({ ...JSON.parse(storage.getItem("focusapp.v1")), lookbackGoal: { show: false }, lookbackGoalAi: { send: true }, deviceAiPick: { use: true }, deviceAiTalk: { use: true } }));
  const aiBefore = loadAiSettings(storage);
  const voiceBefore = loadVoice(storage);
  assert.equal(voiceBefore.readAloud, true, "the test really saved a voice setting");

  const copy = buildBackup({ profile: null, courses: [{ label: "Maths", steps: ["Do problem one"], on: "2026-11-01T10:00:00.000Z" }] }, { nowIso: "2026-11-03T10:00:00.000Z" });
  const parsed = parseBackup(JSON.stringify(copy));
  assert.equal(importSections(parsed.sections, parsed.chats, storage), true);

  assert.deepEqual(loadAiSettings(storage), aiBefore);
  assert.deepEqual(loadVoice(storage), voiceBefore);
  assert.deepEqual(loadDeviceAi(storage), { on: true });
  assert.equal(loadInstallHintHidden(storage), true);
  const saved = JSON.parse(storage.getItem("focusapp.v1"));
  assert.deepEqual(saved.lookbackGoal, { show: false });
  assert.deepEqual(saved.lookbackGoalAi, { send: true });
  assert.deepEqual(saved.deviceAiPick, { use: true });
  assert.deepEqual(saved.deviceAiTalk, { use: true });
  assert.deepEqual(loadCourses(storage).map((c) => c.label), ["Maths"]); // and the copy's own data came in
});

// ---------- the manifest and icons ----------

function pngSize(file) {
  const bytes = readFileSync(file);
  assert.equal(bytes.subarray(1, 4).toString("ascii"), "PNG", `${file} is a PNG`);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test("the manifest names the app, stays inside its own folder, and its icons exist at the sizes it says", () => {
  const manifest = JSON.parse(readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert.equal(manifest.name, "Ben's Steps");
  assert.equal(manifest.display, "standalone");
  for (const key of ["start_url", "scope", "id"]) {
    assert.ok(manifest[key].startsWith("./"), `${key} is relative, so it works under any folder on the server`);
  }
  assert.doesNotMatch(JSON.stringify(manifest), /focus|ADHD|attention/i); // rule 8: no claim about attention
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  const css = readFileSync(path.join(ROOT, "css/styles.css"), "utf8");
  assert.ok(css.includes(`--accent: ${manifest.theme_color}`), "theme colour is the app's accent colour");
  assert.ok(css.includes(`--bg: ${manifest.background_color}`), "background colour is the app's page colour");
  const sizes = new Set();
  const purposes = new Set();
  for (const icon of manifest.icons) {
    const file = path.join(ROOT, icon.src);
    assert.ok(existsSync(file), icon.src);
    const [w, h] = icon.sizes.split("x").map(Number);
    assert.deepEqual(pngSize(file), { width: w, height: h }, icon.src);
    assert.equal(icon.type, "image/png");
    sizes.add(icon.sizes);
    purposes.add(`${icon.sizes} ${icon.purpose}`);
  }
  assert.ok(sizes.has("192x192") && sizes.has("512x512"));
  assert.ok(purposes.has("512x512 maskable"));
  assert.deepEqual(pngSize(path.join(ROOT, "icons/apple-touch-icon.png")), { width: 180, height: 180 });
});

test("the page links the manifest, the touch icon and a theme colour", () => {
  const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<link rel="apple-touch-icon" href="icons\/apple-touch-icon\.png">/);
  assert.match(html, /<meta name="theme-color" content="#4f6b3a">/);
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="Ben's Steps">/);
});
