// Read aloud and speak-to-type (design/voice.md), using the browser's own speech tools, and only where
// the browser has them. A missing tool shows nothing: no disabled button, no error.
// Nothing speaks or listens unless the student pressed a button for it. One thing at a time.
// All text goes on the page with textContent.
import { loadVoice, saveVoice } from "./storage.js";
import { VOICE_WORDS, rateFor, spokenText, pressAction, releaseAction, addSpoken, errorLine } from "./logic/voice.js";
import { el } from "./ui/dom.js";

export const VOICE_CHANGED = "voice-settings-changed";

export function canSpeak() {
  return Boolean(globalThis.speechSynthesis) && typeof globalThis.SpeechSynthesisUtterance === "function";
}

function recogniserClass() {
  const found = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  return typeof found === "function" ? found : null;
}

export function canListen() {
  return recogniserClass() !== null;
}

export function readAloudOn() {
  return canSpeak() && loadVoice().readAloud;
}

export function talkOn() {
  return canListen() && loadVoice().talk;
}

// ---------- Listening ----------

let listening = null; // { recogniser, finish } while the microphone is on
let speaking = null; // { done } while the voice is reading

// Stops the microphone and the voice. Called whenever the student leaves a screen or the page is hidden.
export function stopVoice() {
  if (listening) {
    const current = listening;
    listening = null;
    try {
      current.recogniser.stop();
    } catch {
      // Already stopped.
    }
    current.finish("");
  }
  if (speaking) {
    const current = speaking;
    speaking = null;
    try {
      globalThis.speechSynthesis.cancel();
    } catch {
      // Nothing was speaking.
    }
    current.done();
  }
}

// The microphone button and its line, placed right after the box. It is hidden unless this browser can
// listen and the Talk switch is on. The words go into the box as text; the student still presses Send or Save.
export function addMic(box) {
  const row = el("div", undefined, { class: "voice-row" });
  const mic = el("button", VOICE_WORDS.micLabel, { type: "button", class: "mic", "aria-label": VOICE_WORDS.micLabel, title: VOICE_WORDS.micHint, "aria-pressed": "false" });
  const line = el("p", "", { class: "hint voice-line", role: "status" });
  const explain = el("div", undefined, { class: "voice-explain" });
  explain.hidden = true;
  const okay = el("button", VOICE_WORDS.micOkay, { type: "button" });
  const notNow = el("button", VOICE_WORDS.micNotNow, { type: "button" });
  explain.append(el("p", VOICE_WORDS.micExplain, { class: "hint" }), okay, notNow);
  row.append(mic, line, explain);

  let startedAt = 0;
  let pointerUsed = false;

  function show() {
    row.hidden = !talkOn();
    if (row.hidden) {
      explain.hidden = true;
    }
  }
  show();
  globalThis.addEventListener(VOICE_CHANGED, () => {
    if (!row.isConnected) return;
    show();
  });

  function finish(text) {
    mic.textContent = VOICE_WORDS.micLabel;
    mic.setAttribute("aria-pressed", "false");
    line.textContent = text;
  }

  function run(local) {
    const Recogniser = recogniserClass();
    if (!Recogniser) return;
    stopVoice();
    let recogniser;
    try {
      recogniser = new Recogniser();
    } catch {
      line.textContent = VOICE_WORDS.micUnavailable;
      return;
    }
    recogniser.lang = document.documentElement.lang || globalThis.navigator?.language || "en-US";
    recogniser.continuous = true;
    recogniser.interimResults = false;
    // Where the browser can listen on this device, ask for that. If it cannot for this language, it errors and we try its own service once.
    let triedLocal = false;
    if (local) {
      try {
        if ("processLocally" in recogniser) {
          recogniser.processLocally = true;
          triedLocal = true;
        }
      } catch {
        triedLocal = false;
      }
    }
    let problem = "";
    let retry = false;
    let cut = false;
    const session = { recogniser, finish };
    recogniser.onresult = (event) => {
      if (!box.isConnected) {
        stopVoice();
        return;
      }
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result.isFinal || box.readOnly) continue;
        const next = addSpoken(box.value, result[0]?.transcript ?? "", box.maxLength > 0 ? box.maxLength : 0);
        cut = cut || next.cut;
        box.value = next.text;
        box.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    recogniser.onerror = (event) => {
      if (event.error === "language-not-supported" && triedLocal) {
        retry = true;
        return;
      }
      problem = errorLine(event.error);
    };
    recogniser.onend = () => {
      const stillMine = listening === session;
      if (stillMine) listening = null;
      if (!stillMine && !retry) return; // stopVoice already tidied up
      if (retry) {
        run(false);
        return;
      }
      finish(problem || (cut ? VOICE_WORDS.micTooLong : ""));
    };
    listening = session;
    mic.textContent = VOICE_WORDS.micListening;
    mic.setAttribute("aria-pressed", "true");
    line.textContent = "";
    startedAt = Date.now();
    try {
      recogniser.start();
    } catch {
      listening = null;
      finish(VOICE_WORDS.micUnavailable);
    }
  }

  function mine() {
    return listening !== null && mic.getAttribute("aria-pressed") === "true";
  }

  function begin() {
    if (!loadVoice().micExplained) {
      explain.hidden = false;
      okay.focus();
      return;
    }
    run(true);
  }

  okay.addEventListener("click", () => {
    saveVoice({ ...loadVoice(), micExplained: true });
    explain.hidden = true;
    line.textContent = VOICE_WORDS.micAfterAllowed;
    mic.focus();
  });
  notNow.addEventListener("click", () => {
    explain.hidden = true;
    mic.focus();
  });

  mic.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pointerUsed = true;
    try {
      mic.setPointerCapture(event.pointerId);
    } catch {
      // Holding still works without capture in most browsers.
    }
    if (pressAction(mine()) === "stop") {
      stopVoice();
    } else {
      begin();
    }
  });
  mic.addEventListener("pointerup", () => {
    if (releaseAction(mine(), startedAt, Date.now()) === "stop") stopVoice();
  });
  mic.addEventListener("click", () => {
    // A pointer press already did its work on pointerdown. A click with no pointer press is the keyboard: it toggles.
    if (pointerUsed) {
      pointerUsed = false;
      return;
    }
    if (mine()) stopVoice();
    else begin();
  });

  box.insertAdjacentElement("afterend", row);
  return row;
}

// ---------- Reading aloud ----------

// The Read this step button, or null when the browser cannot speak or the switch is off.
export function readButton(getText) {
  if (!readAloudOn()) return null;
  const node = el("button", VOICE_WORDS.readThis, { type: "button", class: "read-aloud" });
  function reset() {
    node.textContent = VOICE_WORDS.readThis;
  }
  node.addEventListener("click", () => {
    if (speaking && speaking.node === node) {
      stopVoice();
      return;
    }
    const text = spokenText(getText());
    stopVoice();
    if (text === "") return;
    const settings = loadVoice();
    const utterance = new globalThis.SpeechSynthesisUtterance(text);
    utterance.rate = rateFor(settings.speed);
    if (settings.voice) {
      const found = (globalThis.speechSynthesis.getVoices?.() ?? []).find((voice) => voice.voiceURI === settings.voice);
      if (found) utterance.voice = found;
    }
    const mineNow = { node, done: reset };
    utterance.onend = () => {
      if (speaking === mineNow) speaking = null;
      reset();
    };
    utterance.onerror = utterance.onend;
    speaking = mineNow;
    node.textContent = VOICE_WORDS.stopReading;
    try {
      globalThis.speechSynthesis.speak(utterance);
    } catch {
      speaking = null;
      reset();
    }
  });
  return node;
}

globalThis.addEventListener?.("pagehide", stopVoice);
globalThis.document?.addEventListener("visibilitychange", () => {
  if (document.hidden) stopVoice();
});
