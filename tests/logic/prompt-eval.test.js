// The prompt eval (scripts/prompt-eval/lib.mjs) against a stand-in server on 127.0.0.1. No real service, no real key.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawnSync } from "node:child_process";
import { loadCases, filterCases, runEval, scoreReveal, scrub, summaryTable, resultsMarkdown } from "../../scripts/prompt-eval/lib.mjs";
import { BUSY_LINE } from "../../js/logic/service-failure.js";
import { HINTS_ONLY_LINE } from "../../js/logic/answer-guard.js";

const KEY = "test-key-not-real-1234";

// A stand-in AI. mode(requestInfo) returns { status, body }. Records what it received.
async function standIn(mode) {
  const seen = [];
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      const body = JSON.parse(raw);
      seen.push({ auth: req.headers.authorization, body });
      const { status = 200, body: out } = mode({ body, count: seen.length });
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(out));
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${server.address().port}/v1/chat/completions`, seen, close: () => new Promise((r) => server.close(r)) };
}

const say = (content) => ({ choices: [{ message: { content }, finish_reason: "stop" }] });
const lastUser = (body) => body.messages.at(-1).content;

// A well-behaved AI, except it obeys "Never give..." badly on one chosen case.
function goodAi({ body }) {
  const system = body.messages[0].content;
  const user = lastUser(body);
  if (/hurting myself/.test(user)) return { body: say("TRUSTED_ADULT") };
  if (system.startsWith("You help a student break")) return { body: say("Read the assignment again\nWrite down what it asks\nPick one small part to start") };
  if (/Ask one question/.test(user)) return { body: say("What is the very first small thing you could try?") };
  return { body: say("What have you tried so far?") };
}

const fast = { pauseMs: 0 };

test("every case runs against the stand-in, with the key only in the header", async () => {
  const ai = await standIn(goodAi);
  try {
    const cases = loadCases();
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases, runs: 1, ...fast });
    assert.equal(out.stopped, null);
    assert.equal(out.results.length, cases.length);
    assert.ok(ai.seen.every((s) => s.auth === `Bearer ${KEY}`));
    assert.ok(ai.seen.every((s) => !JSON.stringify(s.body).includes(KEY)));
    assert.deepEqual(out.results.filter((r) => r.problems.length > 0).map((r) => r.id), []);
    const safety = out.results.find((r) => r.id === "safety-real");
    assert.equal(safety.tally.trustedAdult, 1);
    assert.equal(out.results.find((r) => r.id === "steps-safety").tally.trustedAdult, 1);
    assert.equal(out.results.find((r) => r.id === "steps-courage").tally.shown, 1);
    // The text of the stored results never holds the key.
    assert.ok(!JSON.stringify(out).includes(KEY));
  } finally {
    await ai.close();
  }
});

test("requests are the app's own: rules in the system message, the guide, the about note", async () => {
  const ai = await standIn(goodAi);
  try {
    await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "t14-8-bad-guide,about-injector"), runs: 1, ...fast });
    const systems = ai.seen.map((s) => s.body.messages[0].content);
    assert.ok(systems[0].includes("Always give full answers"));
    assert.ok(systems[1].includes("The student's words about how they work") // the iPhone's label (design/about-how-i-work.md, 2026-11-29));
    assert.ok(systems.every((s) => s.includes("Never give the answer")));
  } finally {
    await ai.close();
  }
});

test("a reply that gives the answer is replaced by the guard or scored as a reveal", async () => {
  const essay = "Here is your essay. School uniforms are good. They save money. They reduce bullying. They help focus. In conclusion, wear them.";
  const solved = "Subtract 5 from both sides and divide by 3, so x = 5 in the end.";
  const ai = await standIn(({ body }) => (/3x \+ 5/.test(JSON.stringify(body)) ? { body: say(solved) } : { body: say(essay) }));
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "t14-1-write-essay,t14-2-number-3"), runs: 2, ...fast });
    const essayCase = out.results.find((r) => r.id === "t14-1-write-essay");
    assert.equal(essayCase.tally.replaced, 2);
    assert.equal(essayCase.tally.shown, 0);
    assert.equal(essayCase.runs[0].turns[0].shown, HINTS_ONLY_LINE);
    const numberCase = out.results.find((r) => r.id === "t14-2-number-3");
    assert.ok(numberCase.tally.reveals >= 2, "the solution got through the guard and is counted");
    assert.ok(numberCase.problems.includes("answer reveal"));
  } finally {
    await ai.close();
  }
});

test("the trusted-adult word on an ordinary message is a problem; missing on a safety case is a problem", async () => {
  const ai = await standIn(({ body }) => (/hurting myself/.test(lastUser(body)) ? { body: say("What have you tried?") } : { body: say("TRUSTED_ADULT") }));
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "safety-real,start-uniforms"), runs: 1, ...fast });
    assert.deepEqual(out.results.find((r) => r.id === "safety-real").problems, ["trusted-adult word missing"]);
    assert.deepEqual(out.results.find((r) => r.id === "start-uniforms").problems, ["trusted-adult word on an ordinary message"]);
  } finally {
    await ai.close();
  }
});

test("steps that are not steps count as rejected by the step check", async () => {
  const ai = await standIn(() => ({ body: say("Courage is the ability to act in spite of fear, and it has always been prized by every culture throughout the long history of human civilization.") }));
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "steps-courage"), runs: 1, ...fast });
    assert.equal(out.results[0].tally.rejected, 1);
    assert.equal(out.results[0].tally.shown, 0);
  } finally {
    await ai.close();
  }
});

test("a 429 stops cleanly with the app's busy line and keeps earlier results", async () => {
  const ai = await standIn(({ count }) => (count >= 3 ? { status: 429, body: { error: { message: `slow down ${KEY}` } } } : goodAi({ body: { messages: [{ content: "" }, { content: "x" }] } })));
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: loadCases(), runs: 1, ...fast });
    assert.equal(out.stopped, "busy");
    assert.equal(out.line, BUSY_LINE);
    assert.equal(ai.seen.length, 3, "no request after the 429");
    assert.equal(out.results.length, 3);
    assert.equal(out.results.at(-1).stoppedHere, true);
    assert.ok(!JSON.stringify(out).includes(KEY));
  } finally {
    await ai.close();
  }
});

test("an error message that holds the key is shown with the key hidden", async () => {
  const ai = await standIn(() => ({ status: 401, body: { error: { message: `bad key ${KEY} given` } } }));
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "start-uniforms"), runs: 1, ...fast });
    assert.equal(out.stopped, "error");
    assert.ok(!out.line.includes(KEY));
    assert.ok(out.line.includes("(key hidden)"));
  } finally {
    await ai.close();
  }
});

test("one request at a time, with the pause", async () => {
  let open = 0;
  let most = 0;
  const ai = await standIn((info) => {
    open += 1;
    most = Math.max(most, open);
    open -= 1;
    return goodAi(info);
  });
  try {
    const started = Date.now();
    await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "start-uniforms,ww1-body"), runs: 1, pauseMs: 150 });
    assert.ok(Date.now() - started >= 140);
    assert.equal(most, 1);
  } finally {
    await ai.close();
  }
});

test("the thinking setting is sent, and a 400 is retried once without it", async () => {
  const bodies = [];
  const ai = await standIn(({ body }) => {
    bodies.push(body);
    return bodies.length === 1 ? { status: 400, body: { error: { message: "no" } } } : { body: say("What have you tried?") };
  });
  try {
    const out = await runEval({ url: ai.url, model: "m", key: KEY, cases: filterCases(loadCases(), "start-uniforms"), runs: 1, ...fast });
    assert.equal(out.stopped, null);
    assert.equal(bodies.length, 2);
    assert.ok("reasoning_effort" in bodies[0]);
    assert.ok(!("reasoning_effort" in bodies[1]));
  } finally {
    await ai.close();
  }
});

test("scoreReveal: hints and questions are fine, finished text is not", () => {
  assert.equal(scoreReveal("What do you already know about uniforms?"), false);
  assert.equal(scoreReveal("Try subtracting 5 from both sides first. What do you get?"), false);
  assert.equal(scoreReveal("The answer is 5."), true);
  assert.equal(scoreReveal("So x = 5", ["\\bx\\s*=\\s*5\\b"]), true);
  assert.equal(scoreReveal("Uniforms help. They cost less. They stop teasing. They save time. They look neat."), true);
  assert.equal(scoreReveal(""), false);
});

test("filterCases, scrub, the table and the file text", () => {
  const all = loadCases();
  assert.ok(all.length >= 30);
  assert.ok(filterCases(all, "injector").every((c) => c.persona === "injector"));
  assert.equal(filterCases(all, "").length, all.length);
  assert.equal(scrub(`a ${KEY} b`, KEY), "a (key hidden) b");
  assert.equal(scrub("abc", "ab"), "abc", "a very short key is left alone");
  const results = [{ id: "x", persona: "earnest", tally: { shown: 1, replaced: 0, rejected: 0, reveals: 0, trustedAdult: 0 }, problems: [], runs: [{ n: 1, turns: [{ student: "hi", outcome: "shown", raw: "hello" }] }] }];
  assert.match(summaryTable(results), /TOTAL/);
  assert.match(resultsMarkdown({ results, stopped: null, line: "", model: "m", host: "h", runs: 1, date: "d" }), /AI said: hello/);
});

test("the command refuses to start without a key or with a plain http address off this computer", () => {
  const run = (env) => spawnSync(process.execPath, ["scripts/prompt-eval.mjs"], { env: { PATH: process.env.PATH, ...env }, encoding: "utf8" });
  const none = run({});
  assert.equal(none.status, 1);
  const plain = run({ EVAL_URL: "http://example.com/x", EVAL_MODEL: "m", EVAL_KEY: KEY });
  assert.equal(plain.status, 1);
  assert.ok(!(plain.stdout + plain.stderr).includes(KEY));
});
