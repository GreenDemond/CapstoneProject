import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, cardLines, isComplete, NOT_SURE, NOT_SURE_TEXT } from "../../js/logic/focus-intake.js";

const ALL_QUIET = { sound: "quiet", block: "short", pull: "phone", restart: "small-step" };

test("there are exactly four questions, and each offers Not sure", () => {
  assert.equal(QUESTIONS.length, 4);
  for (const question of QUESTIONS) {
    assert.ok(
      question.options.some((option) => option.value === NOT_SURE),
      `${question.id} has a Not sure option`,
    );
  }
});

test("the card shows the student's own picks, in question order", () => {
  const lines = cardLines(ALL_QUIET);
  assert.deepEqual(
    lines.map((line) => line.value),
    ["Quiet", "Short (about 12 minutes)", "Phone", "A very small first step"],
  );
});

test("Not sure shows as Not sure yet, on every question", () => {
  const lines = cardLines({ sound: NOT_SURE, block: NOT_SURE, pull: NOT_SURE, restart: NOT_SURE });
  assert.equal(lines.length, 4);
  assert.ok(lines.every((line) => line.value === NOT_SURE_TEXT));
});

test("unanswered questions are left off the card, and an empty card is fine", () => {
  assert.deepEqual(cardLines({}), []);
  assert.equal(cardLines({ sound: "hiss" }).length, 1);
});

test("an answer that is not one of the options is ignored, not shown", () => {
  assert.deepEqual(cardLines({ sound: "loud-as-possible" }), []);
});

test("the card never mentions flow, focus state, or a diagnosis", () => {
  const text = cardLines({ sound: "hiss", block: "long", pull: "other", restart: "notes" })
    .map((line) => `${line.label} ${line.value}`)
    .join(" ")
    .toLowerCase();
  for (const word of ["flow", "adhd", "diagnos", "treat", "improve"]) {
    assert.equal(text.includes(word), false, word);
  }
});

test("isComplete needs an answer, Not sure included, for all four questions", () => {
  assert.equal(isComplete({}), false);
  assert.equal(isComplete({ ...ALL_QUIET, restart: NOT_SURE }), true);
  assert.equal(isComplete({ sound: "quiet", block: "short", pull: "phone" }), false);
});

// ---- Saved answers and the starting countdown (design/intake-saved.md) ----
import { normalizeIntake, setIntakeAnswer, removeIntakeAnswer, intakeMinutes, startingMinutes } from "../../js/logic/focus-intake.js";
import { buildBackup, parseBackup } from "../../js/logic/backup.js";

test("normalizeIntake keeps offered picks only and gives null for junk", () => {
  assert.deepEqual(normalizeIntake({ sound: "quiet", block: "weird", extra: 1, pull: 5 }), { sound: "quiet" });
  for (const bad of [null, undefined, "x", 7, [], {}, { sound: "nope" }]) {
    assert.equal(normalizeIntake(bad), null);
  }
  assert.equal(normalizeIntake(JSON.parse('{"__proto__":{"sound":"quiet"}}')), null);
});

test("setIntakeAnswer ignores an answer that is not offered, removeIntakeAnswer empties to null", () => {
  assert.deepEqual(setIntakeAnswer({}, "block", "long"), { block: "long" });
  assert.deepEqual(setIntakeAnswer({ block: "long" }, "block", "huge"), { block: "long" });
  assert.deepEqual(setIntakeAnswer(null, "nope", "x"), null);
  assert.equal(removeIntakeAnswer({ block: "long" }, "block"), null);
  assert.deepEqual(removeIntakeAnswer({ block: "long", sound: "quiet" }, "block"), { sound: "quiet" });
});

test("intakeMinutes: short is 12, long is 25, Not sure and nothing give null", () => {
  assert.equal(intakeMinutes({ block: "short" }), 12);
  assert.equal(intakeMinutes({ block: "long" }), 25);
  assert.equal(intakeMinutes({ block: NOT_SURE }), null);
  assert.equal(intakeMinutes(null), null);
});

test("startingMinutes: learned answers win, otherwise the intake pick, otherwise null", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");
  const day = (n) => new Date(now - n * 86400000).toISOString();
  const learned = [
    { minutes: 25, answer: "shorter", on: day(1) },
    { minutes: 25, answer: "shorter", on: day(2) },
    { minutes: 25, answer: "shorter", on: day(3) },
  ];
  const fromLearned = startingMinutes(learned, { block: "long" }, now);
  assert.notEqual(fromLearned, null);
  assert.equal(startingMinutes([], { block: "long" }, now), 25);
  assert.equal(startingMinutes(null, { block: "short" }, now), 12);
  assert.equal(startingMinutes([], null, now), null);
});

test("a copy file carries the answers, and a damaged intake section loads as none", () => {
  const copy = buildBackup({ intake: { block: "short", sound: "bad" } });
  const parsed = parseBackup(JSON.stringify(copy));
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.sections.intake, { block: "short" });
  const damaged = parseBackup(JSON.stringify({ ...copy, data: { ...copy.data, intake: { block: "zzz" }, tips: { stepTipsHidden: true } } }));
  assert.equal(damaged.ok, true);
  assert.equal(damaged.sections.intake, null);
  assert.equal(parseBackup(JSON.stringify({ ...copy, data: { ...copy.data, intake: "oops" } })).ok, false);
});
