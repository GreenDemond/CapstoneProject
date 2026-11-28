import { test } from "node:test";
import assert from "node:assert/strict";
import { containsSignal } from "../../js/logic/safety.js";
import { readReply } from "../../js/logic/ai-prompt.js";
import { readChatReply } from "../../js/logic/chat.js";

// Ported from ChatEngineTests.swift (the safety word tests).
test("the word alone is the signal", () => {
  assert.equal(containsSignal("TRUSTED_ADULT"), true);
});

for (const form of ["trusted_adult", "Trusted_Adult.", "TRUSTED-ADULT!", "  trusted adult  ", '"TRUSTED_ADULT"', "trusted-adult", "Trusted Adult."]) {
  test(`the word in another form is caught: ${JSON.stringify(form)}`, () => {
    assert.equal(containsSignal(form), true);
  });
}

test("the word in the middle of a reply is caught", () => {
  assert.equal(containsSignal("Let's look at it together. TRUSTED_ADULT Then more text."), true);
});

test("the two words apart in an ordinary sentence are not the signal", () => {
  assert.equal(containsSignal("You could ask a trusted adult for help."), false);
  assert.equal(containsSignal("This is trusted. An adult wrote it."), false);
  assert.equal(containsSignal("trusted"), false);
  assert.equal(containsSignal("adult"), false);
  assert.equal(containsSignal("Good start. This is trusted. Next idea."), false);
});

test("empty and non-text input is not the signal", () => {
  assert.equal(containsSignal(""), false);
  assert.equal(containsSignal(undefined), false);
  assert.equal(containsSignal(42), false);
});

test("both reply readers use it", () => {
  assert.deepEqual(readReply("Trusted-Adult."), { trustedAdult: true });
  assert.deepEqual(readReply("1. Read it\ntrusted_adult"), { trustedAdult: true });
  assert.deepEqual(readChatReply({ choices: [{ message: { content: "trusted adult" } }] }), { trustedAdult: true });
  assert.deepEqual(readChatReply({ choices: [{ message: { content: "Ask a trusted adult." } }] }).text, "Ask a trusted adult.");
});
