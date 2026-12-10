// The assignment text kept with the saved steps so Talk can know what the student is working on
// (design/talk-assignment-context.md). Pure logic: no screen, no network. It is the student's own pasted text,
// kept on this device only, and sent to the AI only while "Talking about your assignment" is on.
import { cleanPastedText } from "./clean-text.js";

export const MAX_ASSIGNMENT_SAVED = 1500; // characters kept with the steps (and sent to Talk)

export const TALKING_ABOUT_ASSIGNMENT = "Talking about your assignment";
export const ASSIGNMENT_CLEAR_LABEL = "Clear: stop talking about my assignment";
export const ASSIGNMENT_SENT_LINE = "Your assignment text is sent along with your messages.";

// The text as it is kept: tidied, cut to the limit. Anything that is not text, or is blank, is "".
export function normalizeAssignment(value) {
  if (typeof value !== "string") {
    return "";
  }
  return cleanPastedText(value).slice(0, MAX_ASSIGNMENT_SAVED).trim();
}
