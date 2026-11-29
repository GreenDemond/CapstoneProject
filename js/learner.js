// Glue between the screens and the learner record (design/memory-0-record.md). It reads and writes only through
// storage.js. A failed save of the record never stops the thing the student was doing.
import { loadLearner, saveLearner, loadProfileState } from "./storage.js";
import { syncNoteLines } from "./logic/learner-record.js";

// Brings the record's note lines up to date with the notes saved in My profile. Returns true when nothing needed
// saving or the save was confirmed. Call it after a profile save and when What the app remembers opens.
export function syncNotes() {
  const { profile } = loadProfileState();
  const before = loadLearner();
  const after = syncNoteLines(before, profile.gotInTheWay);
  return after === before ? true : saveLearner(after);
}
