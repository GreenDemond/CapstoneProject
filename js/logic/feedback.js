// Ratings under AI lines (design/memory-3-feedback.md): one tap, three equal choices, stored as "<rating> <move>".
// A port of the iPhone's Feedback (ios/FocusKit/Sources/FocusKit/Logic/Feedback.swift). Pure logic. A rating is
// never sent to an AI and holds nothing the student typed or the AI said.
import { addEntry, parseFeedback, feedbackText, RATINGS } from "./learner-record.js";

export const RATING_WINDOW = 5;
export const RATING_DAYS = 30;
const DAY_MS = 86400000;

// The ratings for one move, newest first.
export function ratingsFor(record, move) {
  return record.entries
    .map((entry, index) => ({ parsed: parseFeedback(entry), index }))
    .filter(({ parsed }) => parsed !== null && parsed.move === move)
    .sort((a, b) => Date.parse(b.parsed.date) - Date.parse(a.parsed.date) || b.index - a.index)
    .map(({ parsed }) => parsed);
}

// One rating line. The id is new each time, so two taps on two different lines are two ratings.
export function addRating(record, rating, move, nowIso, id) {
  if (!RATINGS.includes(rating) || typeof move !== "string" || move.trim() === "" || /\s/.test(move)) {
    return record;
  }
  return addEntry(record, { id, kind: "feedback", date: nowIso, text: feedbackText(rating, move), source: "student", tags: [] });
}

// True when the move should show its own fixed line first: at least three ratings in the newest five from the
// last 30 days, and more than half of them "meh" or "not this". Three "helped" in a row cannot leave a majority
// of the five, so the AI comes first again without a separate rule.
export function showFixedFirst(record, move, nowMs) {
  const oldest = nowMs - RATING_DAYS * DAY_MS;
  const recent = ratingsFor(record, move).filter((one) => Date.parse(one.date) >= oldest).slice(0, RATING_WINDOW);
  if (recent.length < 3) {
    return false;
  }
  return recent.filter((one) => one.rating !== "helped").length * 2 > recent.length;
}

// Per move counts, for the Ratings group. Only moves that have ratings, in a fixed order.
export function ratingCounts(record) {
  const order = ["stuckQuestion", "splitNudge", "chat"];
  const counts = new Map();
  for (const entry of record.entries) {
    const one = parseFeedback(entry);
    if (!one) continue;
    const row = counts.get(one.move) ?? { move: one.move, helped: 0, meh: 0, notthis: 0 };
    row[one.rating] += 1;
    counts.set(one.move, row);
  }
  const rank = (move) => (order.includes(move) ? order.indexOf(move) : order.length);
  return [...counts.values()].sort((a, b) => rank(a.move) - rank(b.move) || a.move.localeCompare(b.move));
}

// Removes only the rating lines.
export function clearRatings(record) {
  return { ...record, entries: record.entries.filter((entry) => entry.kind !== "feedback") };
}
