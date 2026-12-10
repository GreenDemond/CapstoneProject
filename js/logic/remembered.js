// Wording and small helpers for "What the app remembers" (design/memory-4-remembered.md). A port of the iPhone's
// Words.swift remembered* lines and RememberedView.swift. Pure: no screen, no storage.

export const REMEMBERED_INTRO =
  "This is everything the app has saved about you, on this device only. The AI sees only a few of these lines at a time, and only ones that fit what you're doing. Delete anything you like.";

// Who wrote a line. "The app noted this" is an app summary; the others are the student's own words or choice.
export const WROTE = "You wrote this";
export const CHOSE = "You chose this";
export const NOTED = "The app noted this";

// The record's own kinds that get a group when the record holds any (notes are listed under My profile notes,
// and ratings under Ratings). The same names as the iPhone.
export const RECORD_GROUPS = [
  ["obstacle", "Things I told it"],
  ["reflection", "Reflections"],
  ["pattern", "Patterns"],
  ["setting", "Settings"],
  ["course", "Classes"],
];

export const RATINGS_HEADING = "Ratings";
export const RATINGS_NOTE = "Clear my ratings also puts the AI's question first again.";
export const CLEAR_RATINGS = "Clear my ratings";
export const CLEAR_RATINGS_ASK = "Clear all your ratings?";
export const CLEAR_RATINGS_YES = "Yes, clear them";
export const CLEAR_RATINGS_NO = "No, keep them";

const MOVE_NAMES = { stuckQuestion: "Stuck question", splitNudge: "Split-step question", chat: "Talk replies" };

export function moveName(move) {
  return MOVE_NAMES[move] ?? "AI lines";
}

// "Stuck question: Helped 2, Meh 1, Not this 0"
export function ratingLine(count) {
  return `${moveName(count.move)}: Helped ${count.helped}, Meh ${count.meh}, Not this ${count.notthis}`;
}

// The student's own words or a pattern the student confirmed are "You wrote this"; an app summary is "The app noted this".
export function recordLineWho(line) {
  return line.source === "app" ? NOTED : WROTE;
}
