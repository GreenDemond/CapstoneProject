// The weekly reflection (C5, without the AI part; design/coach-weekly-reflection.md). Pure logic: no browser APIs.
// Two optional questions about the week, answered in the student's own words and kept on the device as
// lines the student can delete. The reply is a fixed line: no AI reads the answers in this version.

export const REFLECT_HEADING = "Two questions about your week";
export const REFLECT_HELPED_QUESTION = "What helped this week?";
export const REFLECT_TRY_QUESTION = "One thing to try next week?";
export const REFLECT_HINT = "Both are optional. Write in one or both. Your words stay on this device.";
export const REFLECT_DONE = "Done";
export const REFLECT_FIXED_REPLY = "Noted. Same two questions next week.";
export const REFLECT_NOTHING_LINE = "Nothing was written, so nothing was saved. You can come back to these any time.";
export const REFLECT_HEADING_SAVED = "My answers about my week";
export const MAX_REFLECTIONS = 40;
export const MAX_REFLECTION_LENGTH = 300;
export const REFLECTION_KINDS = { helped: REFLECT_HELPED_QUESTION, tryNext: REFLECT_TRY_QUESTION };

function cleanText(value) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, MAX_REFLECTION_LENGTH).trim() : "";
}

function cleanDate(value) {
  return typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : "";
}

function nextId(items) {
  return items.reduce((high, item) => Math.max(high, item.id), 0) + 1;
}

// Adds one line for each answer that has words, newest first. Blank answers add nothing. Returns the same
// list when both are blank.
export function addReflections(items, { helped = "", tryNext = "" } = {}, nowIso) {
  const date = cleanDate(nowIso);
  let next = items;
  for (const [kind, raw] of [["helped", helped], ["tryNext", tryNext]]) {
    const text = cleanText(raw);
    if (text !== "") {
      next = [{ id: nextId(next), kind, text, date }, ...next];
    }
  }
  return next === items ? items : next.slice(0, MAX_REFLECTIONS);
}

// Checks lines read back from the device. Bad entries are dropped one by one.
export function normalizeReflections(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set();
  const items = [];
  for (const item of raw.slice(0, MAX_REFLECTIONS)) {
    if (!item || typeof item !== "object" || !Number.isInteger(item.id) || item.id < 1 || seen.has(item.id)) continue;
    if (!Object.keys(REFLECTION_KINDS).includes(item.kind)) continue;
    const text = cleanText(item.text);
    if (text === "") continue;
    seen.add(item.id);
    items.push({ id: item.id, kind: item.kind, text, date: cleanDate(item.date) });
  }
  return items;
}

export function removeReflection(items, id) {
  return items.filter((item) => item.id !== id);
}

// One line as shown in What the app remembers: the question, then the student's words.
export function reflectionLine(item) {
  return `${REFLECTION_KINDS[item.kind]} ${item.text}`;
}
