import { test } from "node:test";
import assert from "node:assert/strict";
import { addRating, ratingsFor, showFixedFirst, ratingCounts, clearRatings, RATING_WINDOW } from "../../js/logic/feedback.js";
import { emptyRecord, addEntry, normalizeLearner, recordToSave, parseFeedback } from "../../js/logic/learner-record.js";
import { feedbackRow, FEEDBACK_LABELS } from "../../js/ui/feedback-row.js";

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const DAY = 86400000;
const ago = (days, extra = 0) => new Date(NOW - days * DAY + extra).toISOString();
let counter = 0;
function rated(record, rating, move, iso) {
  counter += 1;
  return addRating(record, rating, move, iso, `r${counter}`);
}
function series(move, ratings, startDaysAgo = 1) {
  // oldest first
  let record = emptyRecord();
  ratings.forEach((rating, i) => {
    record = rated(record, rating, move, ago(startDaysAgo, i * 1000));
  });
  return record;
}

test("a rating writes exactly one line, rating first, with nothing else in it", () => {
  const record = rated(emptyRecord(), "notthis", "chat", ago(0));
  assert.equal(record.entries.length, 1);
  const [line] = record.entries;
  assert.equal(line.text, "notthis chat");
  assert.equal(line.kind, "feedback");
  assert.equal(line.source, "student");
  assert.deepEqual(parseFeedback(line), { rating: "notthis", move: "chat", date: line.date });
  const saved = JSON.stringify(recordToSave(record));
  assert.deepEqual(Object.keys(JSON.parse(saved).entries[0]).sort(), ["date", "id", "kind", "source", "tags", "text"]);
});

test("a bad rating or move writes nothing", () => {
  const record = emptyRecord();
  assert.equal(addRating(record, "great", "chat", ago(0), "x"), record);
  assert.equal(addRating(record, "meh", "", ago(0), "x"), record);
  assert.equal(addRating(record, "meh", "two words", ago(0), "x"), record);
});

test("five Meh or Not this put the fixed question first", () => {
  assert.equal(showFixedFirst(series("stuckQuestion", ["meh", "notthis", "meh", "notthis", "meh"]), "stuckQuestion", NOW), true);
});

test("two of three Meh or Not this is enough; fewer than three ratings changes nothing", () => {
  assert.equal(showFixedFirst(series("stuckQuestion", ["helped", "meh", "notthis"]), "stuckQuestion", NOW), true);
  assert.equal(showFixedFirst(series("stuckQuestion", ["meh", "notthis"]), "stuckQuestion", NOW), false);
  assert.equal(showFixedFirst(emptyRecord(), "stuckQuestion", NOW), false);
});

test("an even split is not a majority", () => {
  assert.equal(showFixedFirst(series("stuckQuestion", ["meh", "helped", "meh", "helped"]), "stuckQuestion", NOW), false);
});

test("only the newest five count", () => {
  const record = series("stuckQuestion", ["meh", "meh", "meh", "meh", "meh", "helped", "helped", "helped", "helped"]);
  assert.equal(RATING_WINDOW, 5);
  assert.equal(showFixedFirst(record, "stuckQuestion", NOW), false);
});

test("three Helped in a row put the AI first again", () => {
  const record = series("stuckQuestion", ["notthis", "notthis", "notthis", "notthis", "notthis", "helped", "helped", "helped"]);
  assert.equal(showFixedFirst(record, "stuckQuestion", NOW), false);
});

test("ratings older than 30 days are ignored", () => {
  const old = series("stuckQuestion", ["meh", "meh", "meh", "meh", "meh"], 40);
  assert.equal(showFixedFirst(old, "stuckQuestion", NOW), false);
  let mixed = old;
  mixed = rated(mixed, "meh", "stuckQuestion", ago(2));
  mixed = rated(mixed, "meh", "stuckQuestion", ago(1));
  assert.equal(showFixedFirst(mixed, "stuckQuestion", NOW), false, "only two recent ratings");
  mixed = rated(mixed, "notthis", "stuckQuestion", ago(0));
  assert.equal(showFixedFirst(mixed, "stuckQuestion", NOW), true);
});

test("ratings of other moves never move the Stuck bias", () => {
  let record = series("chat", ["notthis", "notthis", "notthis", "notthis", "notthis"]);
  record = rated(record, "notthis", "splitNudge", ago(0));
  assert.equal(showFixedFirst(record, "stuckQuestion", NOW), false);
  assert.equal(showFixedFirst(record, "chat", NOW), true);
});

test("150 chat ratings do not remove a Stuck rating", () => {
  let record = rated(emptyRecord(), "meh", "stuckQuestion", ago(20));
  for (let i = 0; i < 150; i += 1) record = rated(record, "helped", "chat", ago(1, i * 1000));
  const loaded = normalizeLearner(JSON.parse(JSON.stringify(recordToSave(record))));
  assert.equal(ratingsFor(loaded, "stuckQuestion").length, 1);
  assert.equal(ratingsFor(loaded, "chat").length, 100);
});

test("counts use only moves that have ratings, in a fixed order, and clearing removes only ratings", () => {
  let record = series("chat", ["helped", "meh"]);
  record = rated(record, "notthis", "stuckQuestion", ago(0));
  record = addEntry(record, { id: "n1", kind: "obstacle", date: ago(0), text: "a note", source: "student" });
  assert.deepEqual(ratingCounts(record), [
    { move: "stuckQuestion", helped: 0, meh: 0, notthis: 1 },
    { move: "chat", helped: 1, meh: 1, notthis: 0 },
  ]);
  const cleared = clearRatings(record);
  assert.deepEqual(cleared.entries.map((e) => e.id), ["n1"]);
  assert.deepEqual(ratingCounts(cleared), []);
  assert.equal(showFixedFirst(cleared, "stuckQuestion", NOW), false);
});

test("a line that is not in the rating shape is ignored by the counts and the bias", () => {
  let record = emptyRecord();
  for (const text of ["great stuckQuestion", "meh", "notthis"]) {
    record = addEntry(record, { id: text, kind: "feedback", date: ago(0), text, source: "student" });
  }
  assert.deepEqual(ratingCounts(record), []);
  assert.equal(showFixedFirst(record, "stuckQuestion", NOW), false);
});

test("the three buttons are equal: same class, same order of labels, each named for the line it rates", () => {
  const calls = [];
  const fake = { created: [] };
  globalThis.document = {
    createElement: (tag) => {
      const node = { tag, children: [], attrs: {}, listeners: {}, className: "", textContent: "" };
      node.setAttribute = (k, v) => { node.attrs[k] = v; };
      node.append = (...kids) => node.children.push(...kids);
      node.replaceChildren = (...kids) => { node.children = kids; };
      node.addEventListener = (type, fn) => { node.listeners[type] = fn; };
      node.focus = () => {};
      fake.created.push(node);
      return node;
    },
  };
  try {
    const row = feedbackRow({ move: "chat", what: "the AI's reply", onRate: (r, m) => calls.push([r, m]) });
    const buttons = row.children;
    assert.deepEqual(buttons.map((b) => b.textContent), Object.values(FEEDBACK_LABELS));
    assert.equal(new Set(buttons.map((b) => b.className)).size, 1);
    assert.deepEqual(buttons.map((b) => b.attrs["aria-label"]), ["Helped: the AI's reply", "Meh: the AI's reply", "Not this: the AI's reply"]);
    buttons[1].listeners.click();
    buttons[1].listeners.click();
    buttons[0].listeners.click();
    assert.deepEqual(calls, [["meh", "chat"]], "a double tap rates once");
    assert.equal(row.children[0].textContent, "Thanks.");
    assert.equal(feedbackRow({ move: "chat", what: "x", rated: true, onRate: () => {} }).children[0].textContent, "Thanks.");
  } finally {
    delete globalThis.document;
  }
});
