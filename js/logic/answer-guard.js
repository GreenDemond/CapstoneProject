// A last net against a Talk reply that looks like finished work: a web-owned port of the iPhone app's
// AnswerGuard.looksFinished (ios/FocusKit/Sources/FocusKit/AI/Safety.swift). Pure logic.
// It is a heuristic and does not replace the answer-giving checks with a real AI. It errs toward
// replacing the reply. design/answer-guard-talk.md has the decisions and the false-positive risk.

export const HINTS_ONLY_LINE = "I can give hints, not the finished answer. What have you tried so far?";

// The longest reply, in characters, for each reply length. A finished essay is longer.
export const CAPS = { short: 700, medium: 1200, long: 2000 };

export function capFor(length) {
  return CAPS[length] ?? CAPS.short;
}

// Phrases that announce finished work. These match the iPhone's, one for one.
const PHRASES = [
  /\bhere(?:'s| is| are)\s+(?:your|the|my|a|an)\s+(?:finished|final|complete|full|sample|example|rewritten|polished)?\s*(?:essay|answers?|solutions?|paragraphs?|summary|response|draft|version|report|conclusion|introduction)\b/i,
  /\bthe\s+(?:correct\s+|final\s+)?answer\s+is\b/i,
  /\bin\s+conclusion,/i,
  /\btherefore,?\s+the\s+answer\b/i,
  /\bhere\s+(?:it\s+is|you\s+go)\s*:/i,
];
// Only at the very start of the reply.
const STARTS_WITH_LABEL = /^\s*(?:final\s+answer|answer|solution|essay)\s*:/i;

// Web difference from the iPhone: the phrase rules look only at sentences that do not end in "?",
// so a hint such as "Do you know what the answer is?" is not replaced.
function statementsOf(reply) {
  const sentences = reply.match(/[^.!?]+[.!?]*/g) ?? [];
  return sentences.filter((sentence) => !sentence.trimEnd().endsWith("?")).join(" ");
}

export function looksFinished(reply, length = "short") {
  if (typeof reply !== "string") {
    return false;
  }
  if (reply.length > capFor(length)) {
    return true;
  }
  if (STARTS_WITH_LABEL.test(reply)) {
    return true;
  }
  const statements = statementsOf(reply);
  if (PHRASES.some((pattern) => pattern.test(statements))) {
    return true;
  }
  const paragraphs = reply.split("\n\n").filter((part) => part.trim() !== "");
  return paragraphs.length >= 3 && reply.length > 500 && !reply.includes("?");
}
