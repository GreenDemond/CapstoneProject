import { test } from "node:test";
import assert from "node:assert/strict";
import { readSuggestReply, readReplyLines, explainRejection, shownReply, MAX_SHOWN_REPLY, NOT_PROCESS_LINE } from "../../js/logic/step-coach.js";
import { whyNotStep, isProcessStep, looksLikeAnswerContent } from "../../js/logic/chat-steps.js";

const THREE = ["Read the prompt", "Outline three points", "Write the first paragraph"];
const stepsOf = (reply, count = 3) => readSuggestReply(reply, count).steps;

// Shapes chat models typically return (no real Gemma sample was available: /tmp/gemma-sample-reply.txt did not exist).
const SHAPES = {
  "an intro line ending in a colon": "Here are the steps for your essay:\n1. Read the prompt\n2. Outline three points\n3. Write the first paragraph",
  "Here's / Sure / Okay intros": "Sure! Here's a plan\n- Read the prompt\n- Outline three points\n- Write the first paragraph",
  "Step N: labels": "Step 1: Read the prompt\nStep 2: Outline three points\nStep 3: Write the first paragraph",
  "bold Step N labels": "**Step 1:** Read the prompt\n**Step 2:** Outline three points\n**Step 3:** Write the first paragraph",
  "a bold label with the step inside": "**Step 1: Read the prompt**\n**Step 2: Outline three points**\n**Step 3: Write the first paragraph**",
  "a label on its own line": "**Step 1**\nRead the prompt\n**Step 2**\nOutline three points\n**Step 3**\nWrite the first paragraph",
  "numbers with a bracket": "1) Read the prompt\n2) Outline three points\n3) Write the first paragraph",
  "bold verb": "1. **Read** the prompt\n2. **Outline** three points\n3. **Write** the first paragraph",
  "italic and underscores": "* *Read* the prompt\n* __Outline__ three points\n* _Write_ the first paragraph",
  "a closing remark": "1. Read the prompt\n2. Outline three points\n3. Write the first paragraph\n\nLet me know if you'd like more detail!",
  "closing remarks, two of them": "Read the prompt\nOutline three points\nWrite the first paragraph\nI hope this helps.\nGood luck!",
  "explanations after a dash": "1. Read the prompt - make sure you know what it asks\n2. Outline three points - pick the strongest ones\n3. Write the first paragraph \u2013 just a rough draft",
  "explanations after a colon": "1. Read the prompt: make sure you know what it asks\n2. Outline three points: pick the strongest ones\n3. Write the first paragraph: a rough draft is fine",
  "blank lines between steps": "Read the prompt\n\nOutline three points\n\n\nWrite the first paragraph\n",
  "a code fence": "```\nRead the prompt\nOutline three points\nWrite the first paragraph\n```",
  "a fence with a language and an intro": "Here are your steps:\n```text\n1. Read the prompt\n2. Outline three points\n3. Write the first paragraph\n```",
  "thinking text": "<think>The student needs three steps.</think>\nRead the prompt\nOutline three points\nWrite the first paragraph",
  "heading marks": "### Read the prompt\n### Outline three points\n### Write the first paragraph",
  "windows line breaks": "Read the prompt\r\nOutline three points\r\nWrite the first paragraph\r\n",
};

for (const [name, reply] of Object.entries(SHAPES)) {
  test(`reader: ${name} gives the three real steps`, () => {
    assert.deepEqual(stepsOf(reply), THREE);
  });
}

test("reader: a Gemma-style reply with an intro line and **Step 1:** labels now yields real steps", () => {
  const reply = "Here are some small steps to get you started on your essay:\n\n**Step 1:** Read the assignment prompt twice.\n**Step 2:** List three ideas about courage.\n**Step 3:** Write one sentence for each idea.\n\nLet me know if you want to go deeper on any of them!";
  assert.deepEqual(stepsOf(reply), ["Read the assignment prompt twice.", "List three ideas about courage.", "Write one sentence for each idea."]);
});

test("reader: the old plain shapes still work", () => {
  assert.deepEqual(stepsOf("1. Read the question again\n- Write one sentence answering it\n• **List** three points\n\n", 5), ["Read the question again", "Write one sentence answering it", "List three points"]);
  assert.deepEqual(stepsOf("Read it\nPlan it", 2), ["Read it", "Plan it"]);
});

// ---- still rejected ----
const STILL_REJECTED = {
  "a finished sentence": "Atticus shows courage by defending Tom Robinson.\nHe stands alone against the town.",
  "a worked answer": "Read the question\nThe answer is 42\nWrite a line",
  "a worked result": "Read it\nCheck that x equals 5\nWrite it",
  "a step that is a finished sentence among steps": "Read the question\nCourage means doing right when it is hard.\nWrite a line",
  "a verb then an answer after a colon": "Write: Atticus Finch shows courage by defending an innocent man in court.",
  "an answer hidden in the explanation (dash)": "Read the prompt - the answer is 42\nOutline it\nWrite it",
  "a long quotation in the explanation": 'Read the prompt: "Courage is not the man with a gun in his hand"\nOutline it\nWrite it',
  "finished-work wording in an intro line": "Here is your essay: rivers carry water to the sea.\nRead it",
  "a step without a doing word": "Understanding the causes of the war\nRead the chapter\nWrite a line",
  "a step that is far too long": `Read ${"everything ".repeat(40)}`,
};
for (const [name, reply] of Object.entries(STILL_REJECTED)) {
  test(`reader: ${name} is still rejected`, () => {
    assert.deepEqual(readSuggestReply(reply, 3), { fallback: "notProcess" });
  });
}

test("reader: an intro-only reply or a reply with only prose gives no steps", () => {
  assert.deepEqual(readSuggestReply("Here are the steps for your essay:", 3), { fallback: "nothing" });
  assert.deepEqual(readSuggestReply("Sure! Here's a plan\nLet me know if you need more.", 3), { fallback: "nothing" });
  assert.deepEqual(readSuggestReply("<think>hmm</think>", 3), { fallback: "nothing" });
  assert.deepEqual(readSuggestReply("```\n```", 3), { fallback: "nothing" });
  assert.deepEqual(readSuggestReply("This is an interesting assignment with many parts to think about.", 3), { fallback: "notProcess" });
});

test("reader: the safety word still wins, in any shape", () => {
  assert.deepEqual(readSuggestReply("Here are the steps:\nTRUSTED_ADULT", 3), { trustedAdult: true });
});

test("reader: an explanation is dropped only when the part before it is a real step of two words or more", () => {
  assert.deepEqual(readReplyLines("Read: it carefully and write down the three main ideas that you find there"), ["Read: it carefully and write down the three main ideas that you find there"]);
  assert.deepEqual(readReplyLines("Read the prompt - make sure you know what it asks"), ["Read the prompt"]);
  // A hyphen inside a word is not a dash.
  assert.deepEqual(readReplyLines("Read the well-known poem"), ["Read the well-known poem"]);
  // A closing line in the middle of the reply is not a closing line.
  assert.deepEqual(readReplyLines("Read it\nLet me know when you finish\nPlan it"), ["Read it", "Let me know when you finish", "Plan it"]);
});

test("reader: nothing is ever invented; every step is a line of the reply with marks and an explanation taken off", () => {
  const reply = "**Step 1:** Read the prompt - twice\n**Step 2:** Outline three points";
  for (const line of readReplyLines(reply)) {
    assert.ok(reply.includes(line), line);
  }
});

// ---- why a reply was left out ----
test("whyNotStep names the first failing check and isProcessStep agrees", () => {
  assert.equal(whyNotStep("Read the prompt"), null);
  assert.equal(whyNotStep(""), "empty");
  assert.equal(whyNotStep("Understanding the causes"), "noVerb");
  assert.equal(whyNotStep("Read the answer is 42"), "finished");
  assert.equal(whyNotStep("Write: Atticus Finch shows courage by defending an innocent man in court."), "finished");
  assert.equal(whyNotStep(`Read ${"everything ".repeat(40)}`), "tooLong");
  for (const text of ["Read the prompt", "", "Understanding the causes", "Read the answer is 42"]) {
    assert.equal(isProcessStep(text), whyNotStep(text) === null);
  }
  assert.equal(looksLikeAnswerContent("the answer is 42"), true);
  assert.equal(looksLikeAnswerContent("make sure you know what it asks"), false);
});

test("the reason names the line and quotes at most 80 characters, calmly", () => {
  assert.equal(explainRejection("Read the prompt\nUnderstanding the causes of the war\nWrite a line"), `Line 2 didn't start with a doing word: "Understanding the causes of the war"`);
  assert.equal(explainRejection("Read the question\nCheck that the answer is 42"), "Line 2 looked like finished work.");
  assert.equal(explainRejection("Read the question\nThe answer is 42"), `Line 2 didn't start with a doing word: "The answer is 42"`);
  assert.equal(explainRejection(`Read ${"everything ".repeat(40)}`), "Line 1 was longer than a step should be.");
  const long = "Understanding considerations regarding multifaceted interrelationships between civilizations during mediaeval times";
  const quoted = explainRejection(`Read it\n${long}`).match(/"(.*)"/)[1];
  assert.ok(quoted.length <= 81, "80 characters and an ellipsis at most");
  assert.ok(quoted.endsWith("\u2026"));
  // Line numbers are lines after the intro and marks are taken off.
  assert.equal(explainRejection("Here are the steps:\n**Step 1:** Read it\n**Step 2:** Courage is brave"), `Line 2 didn't start with a doing word: "Courage is brave"`);
  assert.equal(explainRejection("Read it\nPlan it"), null);
  for (const text of ["Read it\nCheck that the answer is 42", "Courage\nRead it"]) {
    assert.doesNotMatch(explainRejection(text), /you |your |wrong|bad|fail/i);
  }
});

test("the raw reply is shown whole up to about 3,000 characters, then cut with (cut)", () => {
  assert.deepEqual(shownReply("short reply"), { text: "short reply", cut: false });
  assert.deepEqual(shownReply(undefined), { text: "", cut: false });
  const shown = shownReply("x".repeat(MAX_SHOWN_REPLY + 500));
  assert.equal(shown.cut, true);
  assert.equal(shown.text.length, MAX_SHOWN_REPLY);
  assert.equal(MAX_SHOWN_REPLY, 3000);
  assert.match(NOT_PROCESS_LINE, /weren't steps you can do/);
});

// ---- what askService hands to the screen ----
import { afterEach } from "node:test";
import { askService } from "../../js/ai-direct.js";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
const answer = (content, status = 200) => {
  globalThis.fetch = async () => new Response(JSON.stringify(status === 200 ? { choices: [{ message: { content } }] } : { error: { message: "x" } }), { status, headers: { "content-type": "application/json" } });
};
const service = { id: "s", url: "https://h.example.com/v1/chat/completions", model: "m", effort: "low" };
const ask = () => askService(service, "k-12345678", { text: "Write an essay on owls", kind: "essay", count: 3 });

test("askService: a reply that fails the check returns the line plus the raw reply and the reason", async () => {
  const raw = "Owls are nocturnal birds <b>of prey</b>.\nThey hunt at night.";
  answer(raw);
  const result = await ask();
  assert.equal(result.error, NOT_PROCESS_LINE);
  assert.deepEqual(result.rejected, { text: raw, cut: false, reason: `Line 1 didn't start with a doing word: "Owls are nocturnal birds <b>of prey</b>."` });
});

test("askService: a long rejected reply is cut at 3,000 characters", async () => {
  answer(`Owls ${"x".repeat(5000)}`);
  const result = await ask();
  assert.equal(result.rejected.cut, true);
  assert.equal(result.rejected.text.length, 3000);
});

test("askService: accepted steps, the trusted-adult signal, nothing, and a failed request carry no raw reply", async () => {
  answer("Read the prompt\nOutline three points\nWrite the first paragraph");
  assert.equal((await ask()).rejected, undefined);
  answer("TRUSTED_ADULT");
  const adult = await ask();
  assert.deepEqual(adult, { trustedAdult: true });
  answer("Here are the steps:");
  const nothing = await ask();
  assert.equal(nothing.rejected, undefined);
  answer("", 503);
  const failed = await ask();
  assert.equal(failed.rejected, undefined);
  assert.equal(failed.status, 503);
});
