import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeVoice, voiceToSave, rateFor, spokenText, pressAction, releaseAction, addSpoken, errorLine, HOLD_MS, MAX_SPOKEN_LENGTH, VOICE_WORDS } from "../../js/logic/voice.js";
import { loadVoice, saveVoice } from "../../js/storage.js";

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

test("nothing saved, or rubbish saved, means everything off", () => {
  for (const raw of [null, undefined, "x", 5, [], {}, { readAloud: "yes", talk: 1, speed: "warp", voice: 7 }]) {
    assert.deepEqual(normalizeVoice(raw), { readAloud: false, talk: false, micExplained: false, voice: "", speed: "normal" });
  }
});

test("good settings are kept and a long voice name is cut", () => {
  const v = normalizeVoice({ readAloud: true, talk: true, micExplained: true, voice: "x".repeat(500), speed: "slow" });
  assert.equal(v.readAloud, true);
  assert.equal(v.talk, true);
  assert.equal(v.micExplained, true);
  assert.equal(v.voice.length, 200);
  assert.equal(v.speed, "slow");
});

test("all-default settings are not stored; anything else is", () => {
  assert.equal(voiceToSave({}), null);
  assert.equal(voiceToSave({ talk: true }).talk, true);
  assert.equal(voiceToSave({ micExplained: true }).micExplained, true);
});

test("settings round trip through storage, and holds no audio or words", () => {
  const storage = memoryStorage();
  assert.equal(loadVoice(storage).talk, false);
  assert.equal(saveVoice({ readAloud: true, speed: "fast" }, storage), true);
  const back = loadVoice(storage);
  assert.equal(back.readAloud, true);
  assert.equal(back.speed, "fast");
  assert.deepEqual(Object.keys(JSON.parse(storage.getItem("focusapp.v1")).voice).sort(), ["micExplained", "readAloud", "speed", "talk", "voice"]);
  assert.equal(saveVoice({}, storage), true);
  assert.equal(JSON.parse(storage.getItem("focusapp.v1")).voice, undefined);
});

test("with no storage the settings are off", () => {
  assert.equal(loadVoice(null).readAloud, false);
  assert.equal(saveVoice({ talk: true }, null), false);
});

test("speed words map to rates, and a wrong word is normal", () => {
  assert.ok(rateFor("slow") < rateFor("normal"));
  assert.ok(rateFor("fast") > rateFor("normal"));
  assert.equal(rateFor("zzz"), 1);
});

test("spoken text is tidied, cut, and blank text says nothing", () => {
  assert.equal(spokenText("  Read   the\n page "), "Read the page");
  assert.equal(spokenText("   "), "");
  assert.equal(spokenText(null), "");
  assert.equal(spokenText("a".repeat(MAX_SPOKEN_LENGTH + 50)).length, MAX_SPOKEN_LENGTH);
});

test("press starts, or stops if listening; release stops only after a real hold", () => {
  assert.equal(pressAction(false), "start");
  assert.equal(pressAction(true), "stop");
  assert.equal(releaseAction(true, 1000, 1000 + HOLD_MS), "stop");
  assert.equal(releaseAction(true, 1000, 1000 + HOLD_MS - 1), "none");
  assert.equal(releaseAction(false, 1000, 9999), "none");
});

test("spoken words go after what is there", () => {
  assert.deepEqual(addSpoken("", " hello  there "), { text: "hello there", cut: false });
  assert.deepEqual(addSpoken("Write", "a plan"), { text: "Write a plan", cut: false });
  assert.deepEqual(addSpoken("Write ", "a plan"), { text: "Write a plan", cut: false });
  assert.deepEqual(addSpoken("keep", "   "), { text: "keep", cut: false });
  assert.deepEqual(addSpoken("keep", undefined), { text: "keep", cut: false });
  assert.deepEqual(addSpoken(undefined, "hi"), { text: "hi", cut: false });
});

test("words past the box limit are cut and flagged", () => {
  assert.deepEqual(addSpoken("abc", "defgh", 6), { text: "abc de", cut: true });
  assert.deepEqual(addSpoken("abc", "de", 6), { text: "abc de", cut: false });
  assert.equal(addSpoken("abc", "de", 0).cut, false);
});

test("error names give calm lines, and no-speech or aborted say nothing", () => {
  assert.equal(errorLine("not-allowed"), VOICE_WORDS.micDenied);
  assert.equal(errorLine("service-not-allowed"), VOICE_WORDS.micDenied);
  assert.equal(errorLine("no-speech"), "");
  assert.equal(errorLine("aborted"), "");
  assert.equal(errorLine("language-not-supported"), VOICE_WORDS.micUnavailable);
  assert.equal(errorLine("network"), VOICE_WORDS.micTrouble);
  assert.equal(errorLine(undefined), VOICE_WORDS.micTrouble);
});

test("no voice line shames, claims treatment, or promises more than it does", () => {
  for (const line of Object.values(VOICE_WORDS)) {
    assert.doesNotMatch(line, /fail|wrong|missed|ADHD|treat|improve|diagnos/i);
  }
  assert.match(VOICE_WORDS.micExplain, /speech service/);
});
