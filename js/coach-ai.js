// Glue between a screen and the AI helper for coaching moves (js/logic/coach-move.js). No screen code here.
// The same helper the student chose for Talk is used; nothing is sent unless one is ready.
import { getAiSettings } from "./settings.js";
import { inUseHelper, isReady } from "./logic/ai-services.js";
import { readKey } from "./keystore.js";
import { askMove, askIdea } from "./ai-direct.js";

// The helper in use when it is ready, else null.
export function coachHelper() {
  const { services, chosenId } = getAiSettings();
  const helper = inUseHelper(services, chosenId);
  return helper && isReady(helper) ? helper : null;
}

// Runs one move. Returns what askMove returns; with no ready helper or no readable key, { fallback: true }
// and nothing is sent.
export async function runCoachMove(request, signal) {
  const helper = coachHelper();
  const key = helper ? await readKey(helper.id) : null;
  if (!helper || !key) {
    return { fallback: true };
  }
  if (signal?.aborted) {
    return { aborted: true };
  }
  return askMove(helper, key, request, signal);
}

// One idea for the next step. Same rules as runCoachMove.
export async function runIdea(request, signal) {
  const helper = coachHelper();
  const key = helper ? await readKey(helper.id) : null;
  if (!helper || !key) {
    return { fallback: true };
  }
  if (signal?.aborted) {
    return { aborted: true };
  }
  return askIdea(helper, key, request, signal);
}
