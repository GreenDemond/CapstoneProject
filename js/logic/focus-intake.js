// The four questions of "How I like to work" and the text of the first-guess card
// (design/focus-intake.md). Pure logic: no browser APIs, so it is tested on its own.
// Every answer is the student's own pick. Nothing here predicts what will help them.

import { LENGTHS, suggestedLength } from "./block-length.js";

export const NOT_SURE = "unsure";
export const NOT_SURE_TEXT = "Not sure yet";

export const QUESTIONS = [
  {
    id: "sound",
    text: "Sound or quiet?",
    options: [
      { value: "quiet", label: "Quiet" },
      { value: "hiss", label: "A steady background hiss, like a fan" },
      { value: NOT_SURE, label: "Not sure" },
    ],
  },
  {
    id: "block",
    text: "Which work block would you like to try first?",
    options: [
      { value: "short", label: "Short (about 12 minutes)" },
      { value: "long", label: "Longer (about 25 minutes)" },
      { value: NOT_SURE, label: "Not sure" },
    ],
  },
  {
    id: "pull",
    text: "What usually pulls you away?",
    options: [
      { value: "phone", label: "Phone" },
      { value: "browser", label: "Browser or games" },
      { value: "thoughts", label: "My own thoughts" },
      { value: "people", label: "People nearby" },
      { value: "other", label: "Something else" },
      { value: NOT_SURE, label: "Not sure" },
    ],
  },
  {
    id: "restart",
    text: "When you come back after a break, what helps you start?",
    options: [
      { value: "small-step", label: "A very small first step" },
      { value: "notes", label: "A quick look at my notes" },
      { value: "just-start", label: "Just starting" },
      { value: NOT_SURE, label: "Not sure" },
    ],
  },
];

const CARD_LINES = {
  sound: {
    label: "Sound",
    values: {
      quiet: "Quiet",
      hiss: "A steady hiss, like a fan",
    },
  },
  block: {
    label: "Work block to try first",
    values: {
      short: "Short (about 12 minutes)",
      long: "Longer (about 25 minutes)",
    },
  },
  pull: {
    label: "What pulls me away",
    values: {
      phone: "Phone",
      browser: "Browser or games",
      thoughts: "My own thoughts",
      people: "People nearby",
      other: "Something else",
    },
  },
  restart: {
    label: "When I come back",
    values: {
      "small-step": "A very small first step",
      notes: "A quick look at my notes",
      "just-start": "Just starting",
    },
  },
};

// One line per question, in order. Each line says the student's pick, or
// "Not sure yet". Returns [{ id, label, value }]. Unanswered questions are skipped.
export function cardLines(answers) {
  const lines = [];
  for (const question of QUESTIONS) {
    const picked = answers?.[question.id];
    if (picked === undefined) {
      continue;
    }
    const spec = CARD_LINES[question.id];
    const value = picked === NOT_SURE ? NOT_SURE_TEXT : spec.values[picked];
    if (value === undefined) {
      continue;
    }
    lines.push({ id: question.id, label: spec.label, value });
  }
  return lines;
}

// True when every question has an answer (Not sure counts as an answer).
export function isComplete(answers) {
  return QUESTIONS.every((question) => answers?.[question.id] !== undefined);
}

export const INTAKE_HEADING = "How I like to work";
export const SAVED_NOTE = "Your answers are saved on this device only. You can delete them in What the app remembers.";

// Checks answers read back from the device or from a copy file. Only an option the question offers is
// kept; anything else is dropped one by one. No usable answer gives null ("no answers").
export function normalizeIntake(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const clean = {};
  for (const question of QUESTIONS) {
    const picked = Object.hasOwn(raw, question.id) ? raw[question.id] : undefined;
    if (typeof picked === "string" && question.options.some((option) => option.value === picked)) {
      clean[question.id] = picked;
    }
  }
  return Object.keys(clean).length > 0 ? clean : null;
}

// Sets one answer. An answer the question does not offer changes nothing.
export function setIntakeAnswer(answers, id, value) {
  const question = QUESTIONS.find((q) => q.id === id);
  if (!question || !question.options.some((option) => option.value === value)) {
    return answers;
  }
  return { ...(answers ?? {}), [id]: value };
}

// The answers without one question. Returns null when none is left.
export function removeIntakeAnswer(answers, id) {
  const rest = { ...(answers ?? {}) };
  delete rest[id];
  return normalizeIntake(rest);
}

// The countdown length the intake points to: "short" is 12 minutes, "long" is 25. "Not sure" and no
// answer give null. It is only a starting pick.
export function intakeMinutes(answers) {
  const picked = answers?.block;
  const minutes = picked === "short" ? LENGTHS[0] : picked === "long" ? LENGTHS[LENGTHS.length - 1] : null;
  return minutes;
}

// The starting countdown, the same rule as the iPhone: what the student's own "Did that time feel about
// right?" answers point to, otherwise the first guess from "How I like to work", otherwise null.
export function startingMinutes(blockAnswers, answers, nowMs) {
  return suggestedLength(blockAnswers, nowMs) ?? intakeMinutes(answers);
}
