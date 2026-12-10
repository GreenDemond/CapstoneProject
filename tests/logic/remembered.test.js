import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REMEMBERED_INTRO, WROTE, CHOSE, NOTED, RECORD_GROUPS, ratingLine, moveName, recordLineWho } from "../../js/logic/remembered.js";
import { KINDS } from "../../js/logic/learner-record.js";

test("rating lines use plain move names and the iPhone's wording", () => {
  assert.equal(ratingLine({ move: "stuckQuestion", helped: 2, meh: 1, notthis: 0 }), "Stuck question: Helped 2, Meh 1, Not this 0");
  assert.equal(ratingLine({ move: "splitNudge", helped: 0, meh: 0, notthis: 3 }), "Split-step question: Helped 0, Meh 0, Not this 3");
  assert.equal(moveName("chat"), "Talk replies");
  assert.equal(moveName("somethingNew"), "AI lines");
});

test("who wrote a line: the student's words and confirmed patterns are theirs, an app summary is the app's", () => {
  assert.equal(recordLineWho({ source: "student" }), WROTE);
  assert.equal(recordLineWho({ source: "confirmed" }), WROTE);
  assert.equal(recordLineWho({ source: "app" }), NOTED);
  assert.notEqual(CHOSE, WROTE);
});

test("every kind of line the record can hold has a place in the view, except ratings (own group)", () => {
  const shown = RECORD_GROUPS.map(([kind]) => kind);
  for (const kind of KINDS.filter((kind) => kind !== "feedback")) assert.ok(shown.includes(kind), kind);
});

test("the intro says the AI sees only a few lines and that anything can be deleted", () => {
  assert.match(REMEMBERED_INTRO, /only a few of these lines/);
  assert.match(REMEMBERED_INTRO, /Delete anything/);
});

test("no word on this screen is shaming or praising", () => {
  const words = [REMEMBERED_INTRO, WROTE, CHOSE, NOTED, ...RECORD_GROUPS.map((g) => g[1]), ratingLine({ move: "chat", helped: 0, meh: 0, notthis: 0 })].join(" ").toLowerCase();
  for (const bad of ["missed", "behind", "overdue", "failed", "late", "streak", "great", "awesome", "amazing", "score", "points", "diagnos", "adhd"]) {
    assert.equal(new RegExp(`\\b${bad}`).test(words), false, bad);
  }
  const source = readFileSync(new URL("../../js/logic/remembered.js", import.meta.url), "utf8").toLowerCase();
  assert.equal(/\bstreak\b/.test(source.replace(/\/\/.*$/gm, "")), false);
});
