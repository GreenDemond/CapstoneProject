// The rules behind the AI helpers screens (design/settings-ux.md v2). No screen or network code here.
import { kindForStatus, BUSY_LINE, OTHER_SERVICE_LINE, PROBLEM_LINE, COULDNT_ANSWER_LINE } from "./service-failure.js";
import { chatAddress, isReady, OPENROUTER_DEFAULT_MODEL, GOOGLE_DEFAULT_MODEL, GOOGLE_GEMINI_MODEL, GOOGLE_HOST, hostOf, nameTaken, MAX_LABEL, NAME_TAKEN } from "./ai-services.js";

export const OPENROUTER_BASE = "https://openrouter.ai/api/v1";
export const GOOGLE_BASE = "https://generativelanguage.googleapis.com/v1beta/openai";
export const GEMINI_NAME = "Gemini";
export const GEMMA_NAME = "Gemma";
export const GEMMA_HINT = "Google's open AI model. Same Google key.";
// The two Google quick setups; both fill the Google address and go straight to the key step.
export function isGooglePreset(provider) {
  return provider === "google" || provider === "gemma";
}
// The automatic name each Google quick setup gives the helper.
export function presetName(provider) {
  return provider === "gemma" ? GEMMA_NAME : GEMINI_NAME;
}
export const GOOGLE_KEY_PAGE = "https://aistudio.google.com/apikey";

// The three steps shown on the key step for Google (design/gemini-quick-setup.md).
export const GEMINI_STEPS = [
  "Open Google AI Studio and sign in.",
  "Choose Get API key, then Create API key.",
  "Copy the key and paste it below.",
];
export const GEMINI_LINK_TEXT = "Open Google AI Studio";
export const GEMINI_LINK_HINT = "Opens Google's site in a new tab.";
export const GEMINI_RENAMED = "Buttons may be named differently.";
export const GEMINI_BLOCKED = "If Google says no, that's okay. The built-in steps work the same.";
export const GEMINI_PRIVACY = "What you type goes to Google. Don't type your name or private things. Check Google's terms.";
// The note under "How hard should the AI think?" for a Google helper. Only a Gemini model gets the
// "can't switch thinking off" words; Google's Gemma page says Minimal turns Gemma's thinking off, but that is
// documented for the native API only, so the Gemma line says only what Minimal asks for.
export function googleEffortHint(model) {
  const name = typeof model === "string" ? model.toLowerCase().replace(/^models\//, "") : "";
  if (name.startsWith("gemini")) {
    return "Gemini can't fully switch thinking off. Minimal is the lowest, and None is sent as Minimal.";
  }
  if (name.startsWith("gemma")) {
    return "Minimal asks Gemma to keep thinking off. None is sent as Minimal.";
  }
  return "Minimal is the lowest setting Google offers, and None is sent as Minimal.";
}

export function isGoogle(chatUrl) {
  return hostOf(chatUrl) === GOOGLE_HOST;
}

// One status word per helper, with the action it offers. Needs a key comes first when both are missing.
export function helperStatus(service) {
  if (!service.keyReady) {
    return { word: "Needs a key", icon: "!", action: "finish" };
  }
  if (service.model === "") {
    return { word: "Needs an AI picked", icon: "!", action: "finish" };
  }
  if (service.checked === false) {
    return { word: "Not checked yet", icon: "!", action: "check" };
  }
  return { word: "Ready", icon: "✓", action: null };
}

// After removing a helper, keep the choice if it still exists; otherwise the first ready one, or none.
export function choiceAfterRemove(list, removedId, chosenId) {
  const remaining = list.filter((service) => service.id !== removedId);
  if (chosenId !== removedId && remaining.some((service) => service.id === chosenId)) {
    return chosenId;
  }
  return remaining.find((service) => isReady(service) && service.checked !== false)?.id ?? null;
}

// The steps a flow goes through, by mode. Step names: service, key, pick, check.
export function pathFor(mode, service) {
  if (mode === "replaceKey") {
    return ["key", "check"];
  }
  if (mode === "changeAi") {
    return ["pick", "check"];
  }
  if (mode === "finish" && service) {
    if (!service.keyReady) {
      return service.model === "" ? ["key", "pick", "check"] : ["key", "check"];
    }
    return service.model === "" ? ["pick", "check"] : ["check"];
  }
  return ["service", "key", "pick", "check"];
}

export function stepTitle(mode, path, step) {
  if (mode === "replaceKey") {
    return "Replace the key";
  }
  if (mode === "changeAi") {
    return "Change the AI";
  }
  if (path.length === 1) {
    return "Check it works";
  }
  return `Step ${path.indexOf(step) + 1} of ${path.length}`;
}

export function isOpenRouter(chatUrl) {
  return hostOf(chatUrl) === "openrouter.ai";
}

export function looksLikeOpenRouter(typed) {
  try {
    const host = new URL(typed.trim()).hostname;
    return host.includes("openrouter") && host !== "openrouter.ai";
  } catch {
    return false;
  }
}

// Step 1 checks, before any key is typed. Returns { ok, url } or { ok: false, kind }.
export function checkService(provider, typedAddress) {
  const typed = provider === "openrouter" ? OPENROUTER_BASE : isGooglePreset(provider) ? GOOGLE_BASE : typedAddress;
  if (provider === "other") {
    if (typeof typed !== "string" || typed.trim() === "") {
      return { ok: false, kind: "notAddress" };
    }
    if (looksLikeOpenRouter(typed)) {
      return { ok: false, kind: "notOpenRouter" };
    }
  }
  const url = chatAddress(typed);
  if (url === null) {
    return { ok: false, kind: /^https?:\/\//i.test(typed.trim()) ? "unusableAddress" : "notAddress" };
  }
  // Several helpers can share an address. Only the same AI at the same address is refused (addService, pick step).
  return { ok: true, url };
}

// What shows in the pull-down: the preselected AI first, then A to Z.
export function orderModels(ids, preselected) {
  const rest = [...new Set(ids)].filter((id) => id !== preselected).sort((a, b) => a.localeCompare(b));
  return preselected ? [preselected, ...rest] : rest;
}

// provider is the quick setup the student chose ("google" is the Gemini quick setup and starts on the Gemini model;
// the Gemma quick setup and a hand-typed Google address start on the Gemma one).
export function defaultModel(chatUrl, ids, current, provider = "") {
  if (current) {
    return current;
  }
  if (isOpenRouter(chatUrl)) {
    return OPENROUTER_DEFAULT_MODEL;
  }
  if (hostOf(chatUrl) === GOOGLE_HOST) {
    return provider === "google" ? GOOGLE_GEMINI_MODEL : GOOGLE_DEFAULT_MODEL;
  }
  return ids.length === 1 ? ids[0] : "";
}

export function renameService(list, id, label) {
  const name = typeof label === "string" ? label.trim() : "";
  if (name === "" || name.length > MAX_LABEL) {
    return { list, error: `Give it a name up to ${MAX_LABEL} characters.` };
  }
  if (nameTaken(list, name, id)) {
    return { list, error: NAME_TAKEN };
  }
  return { list: list.map((service) => (service.id === id ? { ...service, label: name } : service)), error: null };
}

export function updateService(list, id, changes) {
  return list.map((service) => (service.id === id ? { ...service, ...changes } : service));
}

// "Save it anyway" is offered only when the check could not tell whether the service works.
export function canSaveAnyway(kind) {
  return kind === "network" || kind === "timeout" || kind === "emptyReply" || kind === "stopped";
}

// Which step to go back to for each kind of failure.
export function stepToFix(kind) {
  if (kind === "key") {
    return "key";
  }
  if (kind === "notFound") {
    return "pick";
  }
  return "service";
}

// chatUrl matters only for 402: OpenRouter's means credit, any other host's says nothing about credit.
export function failureKindForStatus(status, chatUrl = "") {
  return kindForStatus(status, chatUrl);
}

const MESSAGES = {
  emptyKey: "Paste your key first.",
  notAddress: "That doesn't look like a web address. It should start with http:// or https://.",
  unusableAddress: "Type the address the service gives you, for example http://host:8080 or https://openrouter.ai/api/v1.",
  notOpenRouter: "That isn't OpenRouter's address. Go back and pick OpenRouter.",
  key: "That key didn't work. Check you copied all of it. A grown-up can help you get a new one.",
  notFound: "Something doesn't match. Let's check the address and the AI together.",
  credit: "This key is out of credit. Whoever manages the account can add more.",
  busy: BUSY_LINE,
  problem: PROBLEM_LINE,
  unanswered: COULDNT_ANSWER_LINE,
  network: "Couldn't reach it. Check your internet. If it still fails, ask a grown-up.",
  listFailed: "Couldn't load the list. You can type the AI's name below.",
  emptyReply: "It replied, but the reply was empty. Try a different AI.",
  timeout: "It didn't answer in time. Try again, or pick a faster AI.",
  stopped: "Stopped. You can try again, go back, or save it anyway.",
  slow: "Still waiting. Slower AIs can take a few minutes.",
  noModel: "Pick an AI from the list, or type its name.",
  noStorage: "This browser can't keep a key safely (private browsing can cause this). Try a normal window.",
  keySaveFailed: "Couldn't save the key on this device, so nothing was saved.",
  listSaveFailed: "Couldn't save on this device, so nothing was saved.",
};

// otherReady: the student has another ready helper, so a busy line also points to it.
// chatUrl is kept so callers need not change; no line depends on the host any more.
// eslint-disable-next-line no-unused-vars
export function setupMessage(kind, _chatUrl = null, otherReady = false) {
  if (kind === "busy" && otherReady) {
    return BUSY_LINE + OTHER_SERVICE_LINE;
  }
  return MESSAGES[kind] ?? MESSAGES.network;
}
