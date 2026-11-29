import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import {
  failureLine,
  kindForStatus,
  readErrorMessage,
  failureDetail,
  hasOtherReady,
  NO_MESSAGE,
  MAX_SAID,
} from "../../js/logic/service-failure.js";
import { askService, askChat, testService, plainFailure } from "../../js/ai-direct.js";

const OR = "https://openrouter.ai/api/v1/chat/completions";
const GOOGLE = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const OTHER = "https://h.example.com/v1/chat/completions";

test("credit wording only for OpenRouter's 402; any other 402 is neutral", () => {
  assert.match(failureLine(402, { chatUrl: OR }), /out of credit/);
  for (const url of [GOOGLE, OTHER, ""]) {
    assert.equal(failureLine(402, { chatUrl: url }), "The service couldn't answer. Try again later.");
    assert.doesNotMatch(failureLine(402, { chatUrl: url }), /credit/i);
  }
});

test("429 is one line for everyone, whether or not another helper is ready (shared spec update)", () => {
  assert.equal(failureLine(429, { chatUrl: GOOGLE }), "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  assert.equal(failureLine(429, { chatUrl: GOOGLE, otherReady: true }), "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  for (const line of [failureLine(429, { otherReady: true }), failureLine(429)]) {
    assert.doesNotMatch(line, /too many|used|quota|credit|\b429\b/i);
  }
});

test("5xx has its own line; keys, addresses and unknown statuses keep theirs", () => {
  for (const status of [500, 502, 503, 599]) {
    assert.equal(failureLine(status), "The service had a problem. Try again in a moment.");
  }
  assert.match(failureLine(401), /didn't accept the key/);
  assert.match(failureLine(403), /didn't accept the key/);
  assert.match(failureLine(404), /address or the model name/);
  assert.equal(failureLine(418), "The service couldn't answer. Try again later.");
  assert.equal(kindForStatus(429), "busy");
  assert.equal(plainFailure(429, { otherReady: true }), failureLine(429, { otherReady: true }));
  // None of the lines names a number or says "busy or out of credit".
  for (const status of [400, 401, 402, 403, 404, 418, 429, 500, 503]) {
    assert.doesNotMatch(failureLine(status, { chatUrl: OR, otherReady: true }), /\b[45]\d\d\b|busy or out of credit/);
  }
});

test("hasOtherReady counts only other ready helpers", () => {
  const ready = (id) => ({ id, label: id, url: OTHER, model: "m", keyReady: true });
  const notReady = { id: "n", label: "n", url: OTHER, model: "m", keyReady: false };
  assert.equal(hasOtherReady([ready("a")], "a"), false);
  assert.equal(hasOtherReady([ready("a"), notReady], "a"), false);
  assert.equal(hasOtherReady([ready("a"), ready("b")], "a"), true);
  assert.equal(hasOtherReady(null, "a"), false);
});

test("the service's message is read from the usual error shapes, as plain text, cut to 300", () => {
  assert.equal(readErrorMessage('{"error":{"code":429,"message":"Resource exhausted. Please try again later.","status":"RESOURCE_EXHAUSTED"}}'), "Resource exhausted. Please try again later.");
  assert.equal(readErrorMessage('[{"error":{"message":"Quota exceeded"}}]'), "Quota exceeded");
  assert.equal(readErrorMessage('{"error":"plain text error"}'), "plain text error");
  assert.equal(readErrorMessage('{"message":"top level"}'), "top level");
  assert.equal(readErrorMessage("<html>Bad gateway</html>"), NO_MESSAGE);
  assert.equal(readErrorMessage(""), NO_MESSAGE);
  assert.equal(readErrorMessage("{}"), NO_MESSAGE);
  assert.equal(readErrorMessage('{"error":{"message":42}}'), NO_MESSAGE);
  assert.equal(readErrorMessage('{"error":{"message":"  a \\n b  "}}'), "a b");
  const long = readErrorMessage(JSON.stringify({ error: { message: "x".repeat(900) } }));
  assert.equal(long.length, MAX_SAID + 1);
  // Markup stays text (the screen sets it with textContent); the key is never shown.
  assert.equal(readErrorMessage('{"error":{"message":"<b>hi</b>"}}'), "<b>hi</b>");
  assert.equal(readErrorMessage('{"error":{"message":"bad key sk-secret-123 sorry"}}', "sk-secret-123"), "bad key (key hidden) sorry");
  assert.deepEqual(failureDetail(429, '{"error":{"message":"slow down"}}'), { status: 429, message: "slow down" });
});

// ---- the network functions, with a stand-in fetch ----
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
function stand(status, body, contentType = "application/json") {
  globalThis.fetch = async () => new Response(body, { status, headers: { "content-type": contentType } });
}
const KEY = "sk-test-key-123456";
const svc = (url) => ({ id: "s1", url, model: "m", effort: "low" });

test("askService, askChat and testService return the line, the status and the message for a 429", async () => {
  stand(429, '{"error":{"message":"Please wait before trying again."}}');
  const a = await askService(svc(GOOGLE), KEY, { text: "write a essay on owls", kind: "essay", count: 5 });
  assert.equal(a.error, "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  assert.equal(a.status, 429);
  assert.equal(a.message, "Please wait before trying again.");
  const a2 = await askService(svc(GOOGLE), KEY, { text: "write a essay on owls", kind: "essay", count: 5, otherReady: true });
  assert.equal(a2.error, "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  const c = await askChat(svc(GOOGLE), KEY, { kind: "essay", guide: "", length: "normal", messages: [{ role: "user", text: "hi" }], otherReady: true });
  assert.equal(c.error, "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  assert.equal(c.status, 429);
  const t = await testService(svc(GOOGLE), KEY);
  assert.deepEqual({ ok: t.ok, kind: t.kind, status: t.status, message: t.message }, { ok: false, kind: "busy", status: 429, message: "Please wait before trying again." });
});

test("a non-JSON error body gives (no message); the key is hidden; a 402 from a non-OpenRouter host has no credit words", async () => {
  stand(503, "<html>down</html>", "text/html");
  const a = await askChat(svc(OTHER), KEY, { kind: "essay", guide: "", length: "normal", messages: [{ role: "user", text: "hi" }] });
  assert.deepEqual({ e: a.error, s: a.status, m: a.message }, { e: "The service had a problem. Try again in a moment.", s: 503, m: "(no message)" });
  stand(402, `{"error":{"message":"payment needed for ${KEY}"}}`);
  const b = await askChat(svc(GOOGLE), KEY, { kind: "essay", guide: "", length: "normal", messages: [{ role: "user", text: "hi" }] });
  assert.equal(b.error, "The service couldn't answer. Try again later.");
  assert.equal(b.status, 402);
  assert.doesNotMatch(b.message, new RegExp(KEY));
  const c = await testService(svc(GOOGLE), KEY);
  assert.equal(c.kind, "unanswered");
  stand(402, "{}");
  const d = await askChat(svc(OR), KEY, { kind: "essay", guide: "", length: "normal", messages: [{ role: "user", text: "hi" }] });
  assert.match(d.error, /out of credit/);
});

test("a network failure has no status to show", async () => {
  globalThis.fetch = async () => {
    throw new TypeError("failed");
  };
  const r = await askChat(svc(OTHER), KEY, { kind: "essay", guide: "", length: "normal", messages: [{ role: "user", text: "hi" }] });
  assert.ok(r.error);
  assert.equal(r.status, undefined);
});
