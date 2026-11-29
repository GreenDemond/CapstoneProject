// Which record lines a coaching move may see (design/memory-1-selector.md). A port of the iPhone's LearnerSelector
// (ios/FocusKit/Sources/FocusKit/Logic/LearnerSelector.swift) and of coach.moves.<key>.sees in ios/Shared/content.json.
// Pure and rules only: the same record gives the same lines. A move with no rule here sees nothing.
import { factLine, quoted } from "./coach-move.js";
import { courseFor, classKey } from "./courses.js";
import { entriesOf, ENTRY_LENGTH, TAGS } from "./learner-record.js";

// At most this many lines, and this many characters of fact text in all. The oldest are dropped first.
export const MAX_LINES = 5;
export const MAX_CHARACTERS = 600;

// The allow-list, one place for review. Each rule: a kind, tags (empty = any), how many, and whether only for this class.
export const SEES = {
  stuckQuestion: [
    { kind: "pattern", tags: ["stuck", "starting"], limit: 2, thisCourse: false },
    { kind: "course", tags: [], limit: 1, thisCourse: true },
  ],
  splitNudge: [],
  tidyQuestion: [],
  settingFollowUp: [],
  weeklyReflection: [],
};

// The web keeps "steps I used for a class" in its own course memory (courses.js), so a class line is made from
// that and is never copied into the record. Its text is the kept steps joined by " / ".
function courseLine(courses, label) {
  const found = courseFor(courses, label);
  if (!found) {
    return null;
  }
  return {
    id: `course-${classKey(found.label)}`,
    kind: "course",
    date: found.on,
    text: found.steps.join(" / ").slice(0, ENTRY_LENGTH).trim(),
    tags: [],
  };
}

const when = (entry) => (entry.date === "" ? 0 : Date.parse(entry.date));

// The lines for one move: { moveKey, course } is the moment (course: this assignment's class label, or "").
// record: the learner record; courses: the web's course memory. Newest first, within the budget.
export function selectLines({ moveKey, course = "" }, record, courses = []) {
  const rules = SEES[moveKey] ?? [];
  const picked = [];
  for (const rule of rules) {
    if (rule.limit <= 0) continue;
    let candidates;
    if (rule.kind === "course") {
      const line = rule.thisCourse ? courseLine(courses, course) : null;
      candidates = line && line.text !== "" ? [line] : [];
    } else {
      const tags = rule.tags.filter((tag) => TAGS.includes(tag));
      candidates = entriesOf(record, rule.kind).filter((entry) => entry.text !== "" && (tags.length === 0 || entry.tags.some((tag) => tags.includes(tag))));
    }
    const newest = candidates
      .map((entry, index) => ({ entry, index }))
      .sort((a, b) => when(b.entry) - when(a.entry) || b.index - a.index)
      .slice(0, rule.limit)
      .map(({ entry }) => entry);
    for (const entry of newest) {
      if (!picked.some((one) => one.id === entry.id)) picked.push(entry);
    }
  }
  const kept = picked
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => when(b.entry) - when(a.entry) || a.index - b.index)
    .map(({ entry }) => entry);
  const size = (lines) => lines.map((line) => lineFact(line)).join("").length;
  while (kept.length > 0 && (kept.length > MAX_LINES || size(kept) > MAX_CHARACTERS)) {
    kept.pop();
  }
  return kept;
}

// One line as a fact: the kind is the label, the text is quoted like every other student word.
export function lineFact(line) {
  return factLine(line.kind, line.text) ?? "";
}

// What the Stuck question's request gets from the lines. base: { facts, source } from stuckFacts. With no lines
// the same base comes back untouched, so an empty record sends exactly what was sent before. The lines go after
// the other facts, just before the ask. Only pattern lines are the student's own words, so only they may widen
// what the question may say (a class line holds steps that may have come from an AI).
export function withRecordLines(base, lines) {
  if (lines.length === 0) {
    return { facts: base.facts, source: base.source, told: [] };
  }
  return {
    facts: [...base.facts, ...lines.map(lineFact).filter((fact) => fact !== "")],
    source: [base.source, ...lines.filter((line) => line.kind === "pattern").map((line) => line.text)].join(" "),
    told: lines.map(toldLine),
  };
}

// What "What the AI was told" shows for a line: its kind and the words exactly as sent.
export function toldLine(line) {
  return `${line.kind}: ${quoted(line.text)}`;
}

export const TOLD_TITLE = "From your notes, the AI was told";
export const RECORD_SENT_HINT = "A few short lines from What the app remembers are sent too.";
