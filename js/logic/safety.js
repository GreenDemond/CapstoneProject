// The safety-word check, a web-owned port of the iPhone app's Safety.containsSignal
// (ios/FocusKit/Sources/FocusKit/AI/Safety.swift). Pure logic: no screen, no network.
// design/prompt-comparison.md, rows 8 and 21.

export const SAFETY_WORD = "TRUSTED_ADULT";

// Upper case; every run of characters that are not letters, digits or spaces becomes one "_".
function normalized(text) {
  return String(text ?? "")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, "_");
}

// True when the text holds the safety word in any letter case and with punctuation around or inside it
// (TRUSTED_ADULT, trusted-adult, "Trusted_Adult."), or is nothing but the two words ("trusted adult").
// The two words apart inside a sentence ("ask a trusted adult") do not count.
export function containsSignal(text, word = SAFETY_WORD) {
  if (typeof text !== "string") {
    return false;
  }
  const target = normalized(word);
  const form = normalized(text);
  if (form.includes(target)) {
    return true;
  }
  const spaced = target.replace(/_/g, " ");
  const bare = form.replace(/^[_\s]+|[_\s]+$/g, "").replace(/\s+/g, " ");
  return bare === spaced;
}
