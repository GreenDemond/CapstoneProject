import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  KINDS, TAGS, CAPS, ENTRY_LENGTH, DELETED_LIMIT, FEEDBACK_PER_MOVE, emptyRecord, makeEntry, normalizeLearner, limitEntries, recordToSave,
  addEntry, removeEntry, deleteEntry, wasDeleted, entriesOf, syncNoteLines, noteLineId, isNoteLine, feedbackText, parseFeedback,
} from "../../js/logic/learner-record.js";
import { loadLearner, saveLearner, deleteRemembered, deleteAllSaved, loadProfileState, saveProfile, STORAGE_KEY } from "../../js/storage.js";
import { addNote, emptyProfile } from "../../js/logic/profile.js";

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: (key) => data.delete(key),
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size;
    },
    _data: data,
  };
}

const at = (n) => new Date(Date.UTC(2026, 10, 1, 0, 0, n)).toISOString();
const line = (kind, n, text = `${kind} ${n}`, extra = {}) => ({ id: `${kind}-${n}`, kind, date: at(n), text, source: "student", tags: [], ...extra });

test("every kind makes a line and reads back", () => {
  let record = emptyRecord();
  KINDS.forEach((kind, i) => {
    record = addEntry(record, line(kind, i, kind === "feedback" ? "helped stuckQuestion" : `a ${kind}`));
  });
  const store = fakeStorage();
  assert.equal(saveLearner(record, store), true);
  const back = loadLearner(store);
  assert.equal(back.entries.length, KINDS.length);
  for (const kind of KINDS) assert.equal(entriesOf(back, kind).length, 1);
});

test("caps keep the newest lines of each kind", () => {
  const entries = [];
  for (const kind of KINDS) {
    for (let i = 0; i < CAPS[kind] + 5; i += 1) entries.push(line(kind, i, kind === "feedback" ? `meh m${i % 6}` : `${kind} ${i}`));
  }
  const kept = limitEntries(entries.map((e) => makeEntry(e)));
  for (const kind of KINDS) {
    const ofKind = kept.filter((entry) => entry.kind === kind);
    assert.equal(ofKind.length, CAPS[kind], kind);
    assert.ok(ofKind.every((entry) => Number(entry.id.split("-")[1]) >= 5), `${kind}: the oldest five went`);
  }
});

test("a busy move cannot push out another move's ratings (100 per move)", () => {
  const entries = [line("feedback", 0, "helped stuckQuestion")];
  for (let i = 1; i <= 150; i += 1) entries.push(line("feedback", i, "meh chat"));
  const kept = limitEntries(entries.map((e) => makeEntry(e)));
  assert.equal(kept.filter((e) => e.text.endsWith("chat")).length, FEEDBACK_PER_MOVE);
  assert.equal(kept.filter((e) => e.text.endsWith("stuckQuestion")).length, 1);
});

test("loading is lenient: missing, damaged, wrong shape and unknown kinds never throw", () => {
  for (const bad of [undefined, null, 5, "x", [], {}, { entries: "no" }, { entries: [null, 3, {}] }]) {
    assert.deepEqual(normalizeLearner(bad), emptyRecord());
  }
  const mixed = normalizeLearner({
    entries: [line("setting", 1), { ...line("mood", 2), kind: "mood" }, { ...line("pattern", 3), source: "robot" }, { ...line("pattern", 4), date: "nope" }, line("obstacle", 5)],
  });
  assert.deepEqual(mixed.entries.map((e) => e.kind), ["setting", "obstacle"]);
});

test("an unknown tag is dropped and the line is kept; known tags stay", () => {
  const entry = makeEntry(line("pattern", 1, "hard to start", { tags: ["starting", "mood", "stuck", "starting"] }));
  assert.deepEqual(entry.tags, ["starting", "stuck"]);
  assert.ok(TAGS.every((tag) => /^[a-z]+$/.test(tag)));
});

test("text is trimmed and cut to 300 characters on creation and on load; blank text is dropped", () => {
  const made = makeEntry(line("obstacle", 1, `  ${"x".repeat(10000)}  `));
  assert.equal(made.text.length, ENTRY_LENGTH);
  const loaded = normalizeLearner({ entries: [line("obstacle", 2, "y".repeat(10000)), line("obstacle", 3, "   ")] });
  assert.equal(loaded.entries.length, 1);
  assert.equal(loaded.entries[0].text.length, ENTRY_LENGTH);
  assert.equal(addEntry(emptyRecord(), line("obstacle", 4, "   ")).entries.length, 0);
});

test("the saved file has exactly these keys, and an empty record saves nothing", () => {
  assert.equal(recordToSave(emptyRecord()), null);
  const saved = recordToSave(addEntry(emptyRecord(), line("setting", 1)));
  assert.deepEqual(Object.keys(saved), ["entries"]);
  assert.deepEqual(Object.keys(saved.entries[0]).sort(), ["date", "id", "kind", "source", "tags", "text"]);
  const withDeleted = recordToSave(deleteEntry(addEntry(emptyRecord(), line("setting", 1)), "setting-1"));
  assert.deepEqual(Object.keys(withDeleted), ["entries", "deleted"]);
});

test("a deleted line is remembered by id and not written back; the list is capped at 200", () => {
  let record = addEntry(emptyRecord(), line("pattern", 1));
  record = deleteEntry(record, "pattern-1");
  assert.equal(entriesOf(record, "pattern").length, 0);
  assert.equal(wasDeleted(record, "pattern-1"), true);
  assert.equal(addEntry(record, line("pattern", 1)), record);
  for (let i = 0; i < 250; i += 1) record = deleteEntry(record, `gone-${i}`);
  assert.equal(record.deleted.length, DELETED_LIMIT);
  assert.equal(record.deleted.at(-1), "gone-249");
});

test("a damaged deleted list loads as empty and keeps the lines; an old file without it loads empty", () => {
  assert.deepEqual(normalizeLearner({ entries: [line("setting", 1)], deleted: "oops" }).deleted, []);
  assert.deepEqual(normalizeLearner({ entries: [line("setting", 1)], deleted: [1, "", "a"] }).deleted, ["a"]);
  assert.equal(normalizeLearner({ entries: [line("setting", 1)] }).deleted.length, 0);
  assert.equal(normalizeLearner({ entries: [line("setting", 1)], deleted: "oops" }).entries.length, 1);
  assert.deepEqual(normalizeLearner({ deleted: Array.from({ length: 300 }, (_, i) => `d${i}`) }).deleted.length, DELETED_LIMIT);
});

test("a duplicate id keeps one line", () => {
  assert.equal(normalizeLearner({ entries: [line("setting", 1), line("setting", 1)] }).entries.length, 1);
  const record = addEntry(addEntry(emptyRecord(), line("setting", 1, "one")), line("setting", 1, "two"));
  assert.deepEqual(record.entries.map((e) => e.text), ["two"]);
});

test("removing a line removes only it", () => {
  let record = addEntry(addEntry(emptyRecord(), line("setting", 1)), line("setting", 2));
  record = removeEntry(record, "setting-1");
  assert.deepEqual(record.entries.map((e) => e.id), ["setting-2"]);
});

test("note lines mirror My profile notes: added, removed with the note, never touching other lines", () => {
  const notes = [{ id: "a", text: "Phone kept buzzing", savedOn: "2026-11-20" }, { id: "b", text: "z".repeat(500), savedOn: "2026-11-21" }];
  let record = addEntry(emptyRecord(), line("obstacle", 9, "written by another feature", { id: "why-1" }));
  record = syncNoteLines(record, notes);
  const mirrored = record.entries.filter(isNoteLine);
  assert.deepEqual(mirrored.map((e) => e.id).sort(), [noteLineId("a"), noteLineId("b")]);
  assert.equal(mirrored.find((e) => e.id === noteLineId("b")).text.length, ENTRY_LENGTH);
  assert.equal(mirrored[0].source, "student");
  assert.equal(syncNoteLines(record, notes), record, "nothing changed, same object");
  const after = syncNoteLines(record, [notes[1]]);
  assert.deepEqual(after.entries.filter(isNoteLine).map((e) => e.id), [noteLineId("b")]);
  assert.ok(after.entries.some((e) => e.id === "why-1"), "another feature's line survives");
});

test("a note line the student deleted is not written back", () => {
  const notes = [{ id: "a", text: "Phone kept buzzing", savedOn: "2026-11-20" }];
  let record = syncNoteLines(emptyRecord(), notes);
  record = deleteEntry(record, noteLineId("a"));
  assert.equal(syncNoteLines(record, notes).entries.length, 0);
});

test("a note with a bad date still gets a line", () => {
  const record = syncNoteLines(emptyRecord(), [{ id: "a", text: "hi", savedOn: "" }]);
  assert.equal(record.entries.length, 1);
});

test("feedback text reads back rating first", () => {
  assert.equal(feedbackText("notthis", "chat"), "notthis chat");
  assert.deepEqual(parseFeedback({ kind: "feedback", text: "meh stuckQuestion", date: at(1) }), { rating: "meh", move: "stuckQuestion", date: at(1) });
  assert.equal(parseFeedback({ kind: "feedback", text: "great chat", date: at(1) }), null);
  assert.equal(parseFeedback({ kind: "feedback", text: "meh", date: at(1) }), null);
});

test("storage: round trip, damaged section, and the other sections are kept", () => {
  const store = fakeStorage();
  const profile = addNote(emptyProfile(), "a note", "2026-11-20", "n1");
  assert.equal(saveProfile(profile, store), true);
  assert.equal(saveLearner(addEntry(emptyRecord(), line("setting", 1)), store), true);
  assert.equal(loadProfileState(store).profile.gotInTheWay.length, 1);
  assert.equal(loadLearner(store).entries.length, 1);
  const data = JSON.parse(store.getItem(STORAGE_KEY));
  data.learner = "garbage";
  store.setItem(STORAGE_KEY, JSON.stringify(data));
  assert.deepEqual(loadLearner(store), emptyRecord());
  assert.deepEqual(loadLearner(null), loadLearner(fakeStorage()));
});

test("Delete all of this and Delete everything remove the record", () => {
  const store = fakeStorage();
  saveLearner(deleteEntry(addEntry(emptyRecord(), line("setting", 1)), "x"), store);
  assert.equal(deleteRemembered(store), true);
  assert.equal(JSON.parse(store.getItem(STORAGE_KEY)).learner, undefined);
  assert.deepEqual(loadLearner(store), emptyRecord());
  saveLearner(addEntry(emptyRecord(), line("setting", 1)), store);
  assert.equal(deleteAllSaved(store), true);
  assert.deepEqual(loadLearner(store), emptyRecord());
  assert.equal(store.getItem(STORAGE_KEY), null);
});

test("never stores a diagnosis, an attention judgment or a person's details: the code and the kinds", () => {
  const source = readFileSync(new URL("../../js/logic/learner-record.js", import.meta.url), "utf8")
    .split("\n")
    .filter((text) => !text.trim().startsWith("//"))
    .join("\n")
    .replace(/\/\/.*$/gm, "")
    .toLowerCase();
  for (const word of ["attention", "focus", "mood", "effort", "diagnos", "adhd", "name", "school", "teacher", "missed", "behind", "overdue", "failed"]) {
    assert.equal(new RegExp(`\\b${word}`).test(source), false, word);
  }
  assert.deepEqual(KINDS, ["setting", "pattern", "obstacle", "reflection", "course", "feedback"]);
});
