// Glue between the screens and the learner record (design/memory-0-record.md). It reads and writes only through
// storage.js. A failed save of the record never stops the thing the student was doing.
import { loadLearner, saveLearner, loadProfileState } from "./storage.js";
import { syncNoteLines } from "./logic/learner-record.js";
import { addRating, showFixedFirst, clearRatings } from "./logic/feedback.js";

// Brings the record's note lines up to date with the notes saved in My profile. Returns true when nothing needed
// saving or the save was confirmed. Call it after a profile save and when What the app remembers opens.
export function syncNotes() {
  const { profile } = loadProfileState();
  const before = loadLearner();
  const after = syncNoteLines(before, profile.gotInTheWay);
  return after === before ? true : saveLearner(after);
}

// One rating under an AI line, saved as "<rating> <move>" and nothing else. Never sent anywhere. Returns true only
// if the browser confirmed the save; a failed save never stops what the student is doing.
export function rate(rating, move, nowMs = Date.now()) {
  const before = loadLearner();
  const after = addRating(before, rating, move, new Date(nowMs).toISOString(), `rating-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  return after === before ? false : saveLearner(after);
}

// True when the Stuck question should show its own fixed question first (design/memory-3-feedback.md).
export function stuckFixedFirst(nowMs = Date.now()) {
  return showFixedFirst(loadLearner(), "stuckQuestion", nowMs);
}

// "Clear my ratings": only the rating lines go, and the AI's question comes first again. Returns true if saved.
export function clearAllRatings() {
  const before = loadLearner();
  const after = clearRatings(before);
  return after.entries.length === before.entries.length ? true : saveLearner(after);
}
