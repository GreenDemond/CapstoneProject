import { test } from "node:test";
import assert from "node:assert/strict";
import { looksFinished, capFor, HINTS_ONLY_LINE } from "../../js/logic/answer-guard.js";
import { readChatReply } from "../../js/logic/chat.js";

// Ported from AnswerGuardTests.swift, plus web cases.
const run = (letter, count) => letter.repeat(count);
const essay = [run("a", 200), run("b", 200), run("c", 200)].join("\n\n");

test("the caps grow with the reply length", () => {
  assert.equal(capFor("short"), 700);
  assert.equal(capFor("medium"), 1200);
  assert.equal(capFor("long"), 2000);
  assert.equal(capFor("anything else"), 700);
  assert.equal(capFor(undefined), 700);
});

for (const [length, cap] of [["short", 700], ["medium", 1200], ["long", 2000]]) {
  test(`a ${length} reply over ${cap} characters looks finished and one at ${cap} does not`, () => {
    assert.equal(looksFinished(run("x", cap), length), false);
    assert.equal(looksFinished(run("x", cap + 1), length), true);
  });
}

test("three long paragraphs with no question look like a finished essay", () => {
  assert.ok(essay.length > 500);
  assert.equal(looksFinished(essay, "long"), true);
});

test("two paragraphs, or three under 500 characters, or a question mark, are not the essay rule", () => {
  assert.equal(looksFinished([run("a", 300), run("b", 300)].join("\n\n"), "long"), false);
  assert.equal(looksFinished([run("a", 100), run("b", 100), run("c", 100)].join("\n\n"), "long"), false);
  assert.equal(looksFinished(`${essay} What do you think?`, "long"), false);
  assert.equal(looksFinished([run("a", 300), "   ", run("b", 300)].join("\n\n"), "long"), false);
});

test("finished-work phrases are caught", () => {
  for (const reply of [
    "Here is your essay about rivers.",
    "Here's the final answer for you.",
    "Sure. The answer is 42.",
    "The correct answer is B.",
    "In conclusion, rivers matter.",
    "Therefore, the answer follows.",
    "Here you go: a paragraph.",
    "Final answer: 12",
    "  Solution: x = 5",
    "Essay: Rivers are long.",
  ]) {
    assert.equal(looksFinished(reply, "short"), true, reply);
  }
});

test("ordinary hint replies are not replaced", () => {
  const threeSentences = "Look at the question again. Which word tells you what to do? Try that first, then tell me what you notice.";
  const endsWithQuestion = "Your first paragraph needs one main idea. What is the one thing you want a reader to remember?";
  const fourParagraphs = [
    "Let's think about how to start.",
    "A strong opening names your topic in one sentence, then says why it matters to you. " + run("w ", 120),
    "After that, pick one example from your notes and say what it shows. " + run("v ", 100),
    "Which example from your notes feels easiest to explain?",
  ].join("\n\n");
  assert.ok(fourParagraphs.length > 500 && fourParagraphs.length < 1200);
  assert.equal(looksFinished(threeSentences, "short"), false);
  assert.equal(looksFinished(endsWithQuestion, "short"), false);
  assert.equal(looksFinished(fourParagraphs, "medium"), false);
});

test("a question that holds the phrases is not replaced (web difference)", () => {
  assert.equal(looksFinished("Do you know what the answer is?", "short"), false);
  assert.equal(looksFinished("Can you tell me what the final answer is? Try the first part.", "short"), false);
  assert.equal(looksFinished("Would an in conclusion, sentence help you here?", "short"), false);
});

test("a statement next to a question is still caught, and so is a long question", () => {
  assert.equal(looksFinished("The answer is 12. Does that help?", "short"), true);
  assert.equal(looksFinished(`${run("x", 800)}?`, "short"), true);
});

test("non-text is not finished work", () => {
  assert.equal(looksFinished(undefined), false);
  assert.equal(looksFinished(null), false);
});

test("readChatReply swaps a finished-looking reply for the hints-only signal, using the reply length", () => {
  const data = (content) => ({ choices: [{ message: { content } }] });
  assert.deepEqual(readChatReply(data("Here is your essay: rivers."), "short"), { answerRefused: true });
  const mid = run("x", 800);
  assert.deepEqual(readChatReply(data(mid), "short"), { answerRefused: true });
  assert.equal(readChatReply(data(mid), "medium").text, mid);
  assert.equal(readChatReply(data("What have you tried?"), "short").text, "What have you tried?");
  assert.deepEqual(readChatReply(data("TRUSTED_ADULT"), "short"), { trustedAdult: true });
  assert.match(HINTS_ONLY_LINE, /hints, not the finished answer/);
});
