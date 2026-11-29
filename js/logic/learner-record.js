// The learner record (design/memory-0-record.md): short lines about how this student works, kept on this
// device only. A port of the iPhone's LearnerRecord (ios/FocusKit/Sources/FocusKit/Storage/LearnerRecord.swift).
// Pure logic: no browser APIs. Every line is the student's own words or a plain app summary. The AI never
// writes here, and nothing here describes the person.

export const KINDS = ["setting", "pattern", "obstacle", "reflection", "course", "feedback"];
export const SOURCES = ["app", "student", "confirmed"];
// A closed set. Never free text, and never from an AI.
export const TAGS = ["starting", "stuck", "drifting", "finishing", "time", "place", "sound"];

// Caps per kind. The newest lines are kept.
export const CAPS = { setting: 40, pattern: 30, obstacle: 200, reflection: 26, course: 20, feedback: 500 };
export const FEEDBACK_PER_MOVE = 100; // so a busy move cannot push out another move's ratings
export const DELETED_LIMIT = 200; // ids only, no text
export const ENTRY_LENGTH = 300;
// The mirror of a My profile note has this id prefix, so syncing never touches a line another feature wrote.
export const NOTE_ID_PREFIX = "note-";

export function emptyRecord() {
  return { entries: [], deleted: [] };
}

function cleanText(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().slice(0, ENTRY_LENGTH).trim();
}

function cleanDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : "";
}

// One line, or null when it is not one this build understands (unknown kind or source, no id, bad date).
// Text is trimmed and cut to 300 characters; tags this build does not know are dropped and the line is kept.
export function makeEntry(raw) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const { id, kind, source, date } = raw;
  if (typeof id !== "string" || id === "" || !KINDS.includes(kind) || !SOURCES.includes(source) || cleanDate(date) === "") {
    return null;
  }
  const tags = Array.isArray(raw.tags) ? [...new Set(raw.tags.filter((tag) => TAGS.includes(tag)))] : [];
  return { id, kind, date, text: cleanText(raw.text), source, tags };
}

// Keeps the newest lines of each kind up to that kind's cap and drops blank text. Feedback is also kept to
// 100 per move. Returns the lines oldest first (the order they were written).
export function limitEntries(entries) {
  const indexed = entries.map((entry, index) => ({ entry, index }));
  const newestFirst = (a, b) => Date.parse(b.entry.date) - Date.parse(a.entry.date) || b.index - a.index;
  const kept = [];
  for (const kind of KINDS) {
    let ofKind = indexed.filter(({ entry }) => entry.kind === kind && entry.text !== "").sort(newestFirst);
    if (kind === "feedback") {
      const perMove = new Map();
      ofKind = ofKind.filter(({ entry }) => {
        const move = parseFeedback(entry)?.move ?? "";
        const seen = (perMove.get(move) ?? 0) + 1;
        perMove.set(move, seen);
        return seen <= FEEDBACK_PER_MOVE;
      });
    }
    kept.push(...ofKind.slice(0, CAPS[kind]));
  }
  return kept.sort((a, b) => Date.parse(a.entry.date) - Date.parse(b.entry.date) || a.index - b.index).map(({ entry }) => entry);
}

// Checks a record read back from the device. A bad line is left out and the rest still load; a missing or
// damaged list is empty. Never throws.
export function normalizeLearner(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return emptyRecord();
  }
  const lines = Array.isArray(raw.entries) ? raw.entries.map((item) => makeEntry(item)).filter((entry) => entry !== null) : [];
  const seen = new Set();
  const entries = lines.filter((entry) => !seen.has(entry.id) && seen.add(entry.id));
  const deleted = Array.isArray(raw.deleted) ? raw.deleted.filter((id) => typeof id === "string" && id !== "").slice(-DELETED_LIMIT) : [];
  return { entries: limitEntries(entries), deleted };
}

// What is saved: nothing at all for an empty record (the section is then removed).
export function recordToSave(record) {
  const entries = limitEntries(record.entries);
  const deleted = record.deleted.slice(-DELETED_LIMIT);
  if (entries.length === 0 && deleted.length === 0) {
    return null;
  }
  return deleted.length === 0 ? { entries } : { entries, deleted };
}

export function entriesOf(record, kind) {
  return record.entries.filter((entry) => entry.kind === kind);
}

// Adds a line, or replaces the one with the same id. A line the student deleted is not written back, and
// blank text writes nothing. Caps are applied when the record is saved.
export function addEntry(record, raw) {
  const entry = makeEntry(raw);
  if (entry === null || entry.text === "" || wasDeleted(record, entry.id)) {
    return record;
  }
  return { ...record, entries: [...record.entries.filter((line) => line.id !== entry.id), entry] };
}

export function removeEntry(record, id) {
  return { ...record, entries: record.entries.filter((entry) => entry.id !== id) };
}

// Removes the line and remembers its id, so a later writer does not put it back.
export function deleteEntry(record, id) {
  const deleted = [...record.deleted.filter((one) => one !== id), id].slice(-DELETED_LIMIT);
  return { entries: record.entries.filter((entry) => entry.id !== id), deleted };
}

export function wasDeleted(record, id) {
  return record.deleted.includes(id);
}

// ---------------------------------------------------------------------------------------------------------
// Obstacle lines: each My profile note is mirrored as one line with the note's own id, so a delete is exact.

export function noteLineId(noteId) {
  return `${NOTE_ID_PREFIX}${noteId}`;
}

export function isNoteLine(entry) {
  return entry.kind === "obstacle" && entry.id.startsWith(NOTE_ID_PREFIX);
}

// Brings the mirrored lines up to date with the notes: a line is added for each note that lacks one, and a
// line for a note that is gone is removed. Lines another feature wrote are never touched. notes: [{ id, text, savedOn }].
// Returns the same record object when nothing changed.
export function syncNoteLines(record, notes) {
  const wanted = new Map();
  for (const note of notes) {
    if (note && typeof note.id === "string" && note.id !== "" && cleanText(note.text) !== "") {
      wanted.set(noteLineId(note.id), note);
    }
  }
  let next = record;
  for (const entry of record.entries) {
    if (isNoteLine(entry) && !wanted.has(entry.id)) {
      next = removeEntry(next, entry.id);
    }
  }
  const have = new Set(next.entries.map((entry) => entry.id));
  for (const [id, note] of wanted) {
    if (have.has(id) || wasDeleted(next, id)) continue;
    const day = cleanDate(note.savedOn) || cleanDate(`${String(note.savedOn ?? "").slice(0, 10)}T12:00:00.000Z`) || new Date().toISOString();
    next = addEntry(next, { id, kind: "obstacle", date: day, text: note.text, source: "student", tags: [] });
  }
  return next.entries.length === record.entries.length && next.entries.every((entry, i) => entry === record.entries[i]) ? record : next;
}

// ---------------------------------------------------------------------------------------------------------
// A rating line's text is "<rating> <move>" (design/memory-3-feedback.md), the rating first, so it can never be
// cut off. The per-move cap above reads it, so the reader lives here; the writers are in feedback.js.

export const RATINGS = ["helped", "meh", "notthis"];

export function feedbackText(rating, move) {
  return `${rating} ${move}`;
}

// { rating, move, date } for a feedback line in that shape, else null.
export function parseFeedback(entry) {
  if (!entry || entry.kind !== "feedback") {
    return null;
  }
  const space = entry.text.indexOf(" ");
  if (space < 1) {
    return null;
  }
  const rating = entry.text.slice(0, space);
  const move = entry.text.slice(space + 1).trim();
  return RATINGS.includes(rating) && move !== "" ? { rating, move, date: entry.date } : null;
}
