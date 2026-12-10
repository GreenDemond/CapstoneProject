// What the student is told when an AI service answers with an error (design/out-of-turns.md). No screen code here.
// One plain line per kind of failure; the wording never blames the student and never shows a counter.
import { isReady, hostOf } from "./ai-services.js";

export const KEY_LINE = "The service didn't accept the key. Check it in Settings.";
export const ADDRESS_LINE = "The service didn't accept the address or the model name. Check both in Settings.";
export const CREDIT_LINE = "The service is out of credit right now. Try again later.";
// One line for every 429, the same as the iPhone (shared spec, update 2026-11-28): Google does not say whether a 429
// is per minute or per day, so there is no "today" wording and no counter.
export const BUSY_LINE = "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.";
export const PROBLEM_LINE = "The service had a problem. Try again in a moment.";
export const COULDNT_ANSWER_LINE = "The service couldn't answer. Try again later.";

export const SAID_SUMMARY = "What the service said";
export const NO_MESSAGE = "(no message)";
export const MAX_SAID = 300;

// True when the helper is the only ready one's opposite: at least one OTHER ready helper exists.
export function hasOtherReady(list, currentId) {
  return Array.isArray(list) && list.some((service) => service && service.id !== currentId && isReady(service));
}

// The kind of failure for an HTTP status. Only OpenRouter's 402 means credit; 402 elsewhere says nothing about credit.
export function kindForStatus(status, chatUrl = "") {
  if (status === 401 || status === 403) {
    return "key";
  }
  if (status === 400 || status === 404) {
    return "notFound";
  }
  if (status === 402) {
    return hostOf(chatUrl) === "openrouter.ai" ? "credit" : "unanswered";
  }
  if (status === 429) {
    return "busy";
  }
  if (status >= 500) {
    return "problem";
  }
  return "unanswered";
}

// The line for the paste screen and Talk. otherReady: the student has at least one OTHER ready helper.
// otherReady is still accepted from callers; the busy line no longer depends on it.
export function failureLine(status, { chatUrl = "" } = {}) {
  switch (kindForStatus(status, chatUrl)) {
    case "key":
      return KEY_LINE;
    case "notFound":
      return ADDRESS_LINE;
    case "credit":
      return CREDIT_LINE;
    case "busy":
      return BUSY_LINE;
    case "problem":
      return PROBLEM_LINE;
    default:
      return COULDNT_ANSWER_LINE;
  }
}

// The message text inside an error body, as plain text: {error:{message}}, [{error:{message}}], {error:"..."} or
// {message}. Anything else, or a body that is not JSON, gives NO_MESSAGE. Cut to MAX_SAID characters.
// secret (optional) is removed from the text, so a key can never be shown.
export function readErrorMessage(bodyText, secret = "") {
  let data;
  try {
    data = JSON.parse(String(bodyText ?? ""));
  } catch {
    return NO_MESSAGE;
  }
  const first = Array.isArray(data) ? data[0] : data;
  const candidate = first?.error?.message ?? (typeof first?.error === "string" ? first.error : undefined) ?? first?.message;
  if (typeof candidate !== "string" || candidate.trim() === "") {
    return NO_MESSAGE;
  }
  let text = candidate.replace(/\s+/g, " ").trim();
  if (typeof secret === "string" && secret.length >= 4) {
    text = text.split(secret).join("(key hidden)");
  }
  return text.length > MAX_SAID ? `${text.slice(0, MAX_SAID)}…` : text;
}

// { status, message } for the "What the service said" view. Never headers, the request or the key.
export function failureDetail(status, bodyText, secret = "") {
  return { status, message: readErrorMessage(bodyText, secret) };
}
