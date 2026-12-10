import { test } from "node:test";
import assert from "node:assert/strict";
import {
  helperStatus,
  choiceAfterRemove,
  pathFor,
  stepTitle,
  checkService,
  orderModels,
  defaultModel,
  renameService,
  canSaveAnyway,
  stepToFix,
  failureKindForStatus,
  setupMessage,
  looksLikeOpenRouter,
  GOOGLE_BASE,
  GEMINI_NAME,
  isGoogle,
  GEMMA_NAME,
  isGooglePreset,
  presetName,
  googleEffortHint,
} from "../../js/logic/settings-flow.js";
import { addService, normalizeServices, readModelIds, inUseHelper, modelTaken, GOOGLE_DEFAULT_MODEL, GOOGLE_GEMINI_MODEL } from "../../js/logic/ai-services.js";

const ready = { id: "a", label: "A", url: "https://a.example.com/v1/chat/completions", model: "m", keyReady: true, checked: true };

test("one status word per helper, with the key checked first", () => {
  assert.equal(helperStatus(ready).word, "Ready");
  assert.equal(helperStatus({ ...ready, keyReady: false, model: "" }).word, "Needs a key");
  assert.equal(helperStatus({ ...ready, model: "" }).word, "Needs an AI picked");
  assert.equal(helperStatus({ ...ready, checked: false }).word, "Not checked yet");
  assert.equal(helperStatus({ ...ready, checked: false }).action, "check");
  assert.equal(helperStatus(ready).action, null);
});

test("older saved helpers (no model, with or without a key) show the right status", () => {
  const { services } = normalizeServices({ services: [{ id: "x", label: "Old", url: "https://old.example.com/v1/chat/completions", keyHint: "1234" }] });
  assert.equal(services[0].model, "");
  assert.equal(services[0].checked, true);
  assert.equal(helperStatus(services[0]).word, "Needs a key");
  assert.equal(helperStatus({ ...services[0], keyReady: true }).word, "Needs an AI picked");
});

test("removing the helper in use picks the first ready one, or none, and never an unready one", () => {
  const unready = { ...ready, id: "b", keyReady: false };
  const list = [ready, unready, { ...ready, id: "c" }];
  assert.equal(choiceAfterRemove(list, "a", "a"), "c");
  assert.equal(choiceAfterRemove(list, "b", "a"), "a");
  assert.equal(choiceAfterRemove([ready, unready], "a", "a"), null);
});

test("the steps depend on what is missing, and single-step flows have their own titles", () => {
  assert.deepEqual(pathFor("add"), ["service", "key", "pick", "check"]);
  assert.deepEqual(pathFor("finish", { ...ready, keyReady: false, model: "" }), ["key", "pick", "check"]);
  assert.deepEqual(pathFor("finish", { ...ready, model: "" }), ["pick", "check"]);
  assert.deepEqual(pathFor("finish", { ...ready, checked: false }), ["check"]);
  assert.equal(stepTitle("add", pathFor("add"), "key"), "Step 2 of 4");
  assert.equal(stepTitle("replaceKey", pathFor("replaceKey"), "key"), "Replace the key");
  assert.equal(stepTitle("changeAi", pathFor("changeAi"), "pick"), "Change the AI");
});

test("step 1 refuses bad, duplicate, and lookalike addresses before any key is typed", () => {
  assert.equal(checkService("other", "").kind, "notAddress");
  assert.equal(checkService("other", "nope").kind, "notAddress");
  assert.equal(checkService("other", "https://x.example.com/custom/run").kind, "unusableAddress");
  assert.equal(checkService("other", "https://openrouter.evil.example").kind, "notOpenRouter");
  // A second helper at the same address is allowed at step 1 (the same AI is refused later).
  assert.equal(checkService("openrouter", "").ok, true);
  assert.equal(checkService("other", "http://host:8080").url, "http://host:8080/v1/chat/completions");
  assert.equal(looksLikeOpenRouter("https://openrouter.ai"), false);
});

test("the AI pull-down starts with the preselected one, then A to Z, without repeats", () => {
  assert.deepEqual(orderModels(["b", "a", "c", "a"], "z-default"), ["z-default", "a", "b", "c"]);
  assert.deepEqual(orderModels(["b", "a"], ""), ["a", "b"]);
});

test("Google starts on models/gemma-4-26b-a4b-it, listed or not, once; others unchanged", () => {
  const g = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const d = "models/gemma-4-26b-a4b-it";
  assert.equal(defaultModel(g, ["models/a", "models/b"], ""), d);
  assert.equal(defaultModel(g, [], "models/mine"), "models/mine");
  assert.equal(defaultModel("https://openrouter.ai/api/v1/chat/completions", [], ""), "openrouter/free");
  assert.equal(defaultModel("https://h.example.com/v1/chat/completions", ["a", "b"], ""), "");
  assert.deepEqual(orderModels(["models/b", "models/a"], d), [d, "models/a", "models/b"]);
  assert.deepEqual(orderModels(["models/b", d, "models/a"], d), [d, "models/a", "models/b"]);
});

test("OpenRouter defaults to openrouter/free even if the list lacks it, and a lone AI is picked", () => {
  assert.equal(defaultModel("https://openrouter.ai/api/v1/chat/completions", ["x"], ""), "openrouter/free");
  assert.equal(defaultModel("https://h.example.com/v1/chat/completions", ["only"], ""), "only");
  assert.equal(defaultModel("https://h.example.com/v1/chat/completions", ["a", "b"], ""), "");
  assert.equal(defaultModel("https://openrouter.ai/api/v1/chat/completions", [], "mine"), "mine");
});

test("model names from a service keep only plain names", () => {
  const ids = readModelIds({ data: [{ id: "ok/model:free" }, { id: "<b>bad</b>" }, { id: "has space" }, { id: "~x/y" }, { id: "a".repeat(101) }] });
  assert.deepEqual(ids, ["ok/model:free", "~x/y"]);
});

test("rename needs a name, and Save it anyway is offered only when the check could not tell", () => {
  assert.ok(renameService([ready], "a", "  ").error);
  assert.equal(renameService([ready], "a", "New").list[0].label, "New");
  assert.equal(canSaveAnyway("network"), true);
  assert.equal(canSaveAnyway("timeout"), true);
  assert.equal(canSaveAnyway("emptyReply"), true);
  assert.equal(canSaveAnyway("key"), false);
  assert.equal(canSaveAnyway("notFound"), false);
  assert.equal(stepToFix("key"), "key");
  assert.equal(stepToFix("notFound"), "pick");
  assert.equal(stepToFix("network"), "service");
});

test("every failure has a plain message, and none blames the student or names a status code", () => {
  for (const status of [400, 401, 402, 403, 404, 429, 500, 503, 418]) {
    const message = setupMessage(failureKindForStatus(status));
    assert.ok(message.length > 10);
    assert.doesNotMatch(message, /\b(4\d\d|5\d\d)\b/);
  }
  // Changed on purpose (2026-11-28): only OpenRouter's 402 means credit; any other 402 is a neutral line.
  assert.equal(failureKindForStatus(402, "https://openrouter.ai/api/v1/chat/completions"), "credit");
  assert.equal(failureKindForStatus(402, "https://h.example.com/v1/chat/completions"), "unanswered");
  assert.equal(failureKindForStatus(402), "unanswered");
  assert.equal(failureKindForStatus(429), "busy");
  assert.equal(failureKindForStatus(503), "problem");
  assert.doesNotMatch(setupMessage("unanswered"), /credit/i);
});

test("helper ids never repeat, even after one is removed and another added", () => {
  let list = addService([], { label: "A", url: "https://a.example.com" }).list;
  list = addService(list, { label: "B", url: "https://b.example.com" }).list;
  const removedId = list[0].id;
  list = list.filter((s) => s.id !== removedId);
  list = addService(list, { label: "C", url: "https://c.example.com" }).list;
  assert.equal(new Set(list.map((s) => s.id)).size, list.length);
  assert.ok(!list.some((s) => s.label === "C" && s.id === removedId));
});

test("the helper in use is not switched to another unless it is gone, and saved-anyway helpers are never picked", () => {
  const unready = { ...ready, id: "u", keyReady: false };
  const unchecked = { ...ready, id: "n", checked: false };
  assert.equal(inUseHelper([unready, ready], "u").id, "u");
  assert.equal(inUseHelper([unready, ready], "gone").id, "a");
  assert.equal(inUseHelper([unready], null), null);
  assert.equal(inUseHelper([unchecked], null), null);
  assert.equal(inUseHelper([unchecked], "n").id, "n");
});

test("renaming refuses a name another helper has, ignoring case, but allows the same helper's own name", () => {
  const list = [{ ...ready, id: "a", label: "Maths" }, { ...ready, id: "b", label: "Essays" }];
  assert.match(renameService(list, "b", " maths ").error, /already have a helper called that/);
  assert.equal(renameService(list, "a", "MATHS").error, null);
  assert.equal(renameService(list, "b", "Writing").list[1].label, "Writing");
});

test("Google Gemini needs no typed address and ends up the same as adding the address by hand", () => {
  const checked = checkService("google", "");
  assert.equal(checked.ok, true);
  assert.equal(checked.url, "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions");
  assert.equal(checkService("google", "ignored").url, checked.url);
  assert.equal(isGoogle(checked.url), true);
  assert.equal(isGoogle("https://openrouter.ai/api/v1/chat/completions"), false);
  assert.equal(checkService("other", GOOGLE_BASE).url, checked.url);
  assert.equal(defaultModel(checked.url, [], "", "google"), "models/gemini-flash-lite-latest");
  const quick = addService([], { label: GEMINI_NAME, url: checked.url, model: defaultModel(checked.url, [], "", "google"), keyHint: "1234", keyReady: true });
  const byHand = addService([], { label: "Gemini", url: GOOGLE_BASE, model: "models/gemini-flash-lite-latest", keyHint: "1234", keyReady: true });
  assert.equal(quick.error, null);
  const { id: quickId, ...quickFields } = quick.list[0];
  const { id: handId, ...handFields } = byHand.list[0];
  assert.ok(quickId && handId);
  assert.deepEqual(quickFields, handFields);
  // Changed on purpose (2026-11-29): Google helpers start on Minimal, not Low.
  assert.equal(quick.list[0].effort, "minimal");
  assert.equal(quick.list[0].keyHint, "1234");
});

test("the busy line is the same one line for every host and every number of helpers", () => {
  const google = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  assert.equal(setupMessage("busy", google), "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  assert.equal(setupMessage("busy", "https://openrouter.ai/api/v1/chat/completions"), setupMessage("busy", google));
  assert.equal(setupMessage("busy", google, true), "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow.");
  assert.doesNotMatch(setupMessage("busy", google, true), /too many|\b(4\d\d|5\d\d)\b|quota/i);
  assert.equal(setupMessage("problem"), "The service had a problem. Try again in a moment.");
});

test("Google Gemma needs no typed address and ends up the same as adding it by hand", () => {
  const checked = checkService("gemma", "ignored");
  assert.equal(checked.ok, true);
  assert.equal(checked.url, checkService("google", "").url);
  assert.equal(GOOGLE_DEFAULT_MODEL, "models/gemma-4-26b-a4b-it");
  assert.equal(GOOGLE_GEMINI_MODEL, "models/gemini-flash-lite-latest");
  assert.equal(defaultModel(checked.url, [], "", "gemma"), "models/gemma-4-26b-a4b-it");
  // Changed on purpose (parent's call 2026-11-28): a hand-typed Google address now starts on Gemma too.
  // Only the Gemini quick setup starts on the Gemini model.
  assert.equal(defaultModel(checked.url, [], "", "google"), "models/gemini-flash-lite-latest");
  assert.equal(defaultModel(checked.url, [], "", "other"), "models/gemma-4-26b-a4b-it");
  assert.equal(defaultModel(checked.url, [], ""), "models/gemma-4-26b-a4b-it");
  // A model already chosen is kept.
  assert.equal(defaultModel(checked.url, [], "models/gemma-4-31b-it", "gemma"), "models/gemma-4-31b-it");
  assert.equal(GEMMA_NAME, "Gemma");
  assert.equal(presetName("gemma"), "Gemma");
  assert.equal(presetName("google"), "Gemini");
  assert.equal(isGooglePreset("gemma"), true);
  assert.equal(isGooglePreset("google"), true);
  assert.equal(isGooglePreset("other"), false);

  const model = defaultModel(checked.url, [], "", "gemma");
  const quick = addService([], { label: GEMMA_NAME, url: checked.url, model, keyHint: "1234", keyReady: true });
  const byHand = addService([], { label: "Gemma", url: GOOGLE_BASE, model: "models/gemma-4-26b-a4b-it", keyHint: "1234", keyReady: true });
  assert.equal(quick.error, null);
  const { id: quickId, ...quickFields } = quick.list[0];
  const { id: handId, ...handFields } = byHand.list[0];
  assert.ok(quickId && handId);
  assert.deepEqual(quickFields, handFields);
  assert.equal(quick.list[0].effort, "minimal");
  assert.equal(quick.list[0].model, "models/gemma-4-26b-a4b-it");
});

test("a Gemini helper and a Gemma helper can coexist; the same address and AI is refused", () => {
  const url = checkService("google", "").url;
  const gemini = addService([], { label: "Gemini", url, model: defaultModel(url, [], "", "google"), keyReady: true });
  const both = addService(gemini.list, { label: "Gemma", url, model: defaultModel(url, [], "", "gemma"), keyReady: true });
  assert.equal(both.error, null);
  assert.equal(both.list.length, 2);
  assert.equal(modelTaken(both.list, url, "models/gemma-4-26b-a4b-it"), true);
  const again = addService(both.list, { label: "Gemma two", url, model: "models/gemma-4-26b-a4b-it" });
  assert.match(again.error, /already have a helper for that AI/);
  const sameName = addService(gemini.list, { label: "gemma", url, model: "models/gemma-4-26b-a4b-it" });
  assert.equal(sameName.error, null);
  assert.match(addService(both.list, { label: "GEMMA", url, model: "models/gemma-4-31b-it" }).error, /already have a helper called that/);
  // The same key serves both: reuse is by address, which is the same.
  assert.equal(both.list[0].url, both.list[1].url);
});

test("the Minimal note says Gemini can't switch thinking off only for Gemini models", () => {
  assert.match(googleEffortHint("models/gemini-flash-lite-latest"), /Gemini can't fully switch thinking off/);
  assert.match(googleEffortHint("gemini-2.5-flash"), /Gemini can't fully switch thinking off/);
  for (const model of ["models/gemma-4-26b-a4b-it", "gemma-4-31b-it"]) {
    assert.equal(googleEffortHint(model), "Minimal asks Gemma to keep thinking off. None is sent as Minimal.");
    assert.doesNotMatch(googleEffortHint(model), /can't/);
  }
  // Unknown or missing model: neutral, no claim about any model.
  for (const model of ["models/other-x", "", undefined, null, 5]) {
    assert.doesNotMatch(googleEffortHint(model), /Gemini|Gemma|can't/);
  }
});
