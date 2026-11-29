// The "Voice" part of Settings (design/voice.md), like Me > Voice on the iPhone: Read aloud and Talk switches,
// which voice, and speed. Both are off at first. If this browser has neither speech tool, nothing is shown.
// All text is set with textContent.
import { loadVoice, saveVoice } from "./storage.js";
import { VOICE_WORDS, SPEEDS } from "./logic/voice.js";
import { canSpeak, canListen, stopVoice, VOICE_CHANGED } from "./voice.js";
import { el } from "./ui/dom.js";

const SPEED_LABELS = { slow: VOICE_WORDS.speedSlow, normal: VOICE_WORDS.speedNormal, fast: VOICE_WORDS.speedFast };

export function renderVoiceSection(container) {
  container.replaceChildren();
  const speak = canSpeak();
  const listen = canListen();
  container.hidden = !(speak || listen);
  if (container.hidden) return;

  const status = el("p", "", { id: "voice-status", class: "hint", role: "status" });

  function change(patch) {
    const ok = saveVoice({ ...loadVoice(), ...patch });
    if (!ok) {
      status.textContent = "That could not be saved in this browser.";
    } else {
      status.textContent = "";
    }
    if (patch.readAloud === false || patch.talk === false) stopVoice();
    globalThis.dispatchEvent(new Event(VOICE_CHANGED));
    draw();
  }

  function switchRow(id, label, note, checked, onChange) {
    const row = el("p");
    const box = el("input", undefined, { type: "checkbox", id });
    box.checked = checked;
    box.addEventListener("change", () => onChange(box.checked));
    row.append(box, " ", el("label", label, { for: id }));
    return [row, el("p", note, { class: "hint" })];
  }

  function draw() {
    const current = loadVoice();
    container.replaceChildren(el("h3", VOICE_WORDS.heading, { id: "voice-heading" }));
    if (speak) {
      container.append(...switchRow("voice-read", VOICE_WORDS.readAloud, VOICE_WORDS.readAloudNote, current.readAloud, (on) => change({ readAloud: on })));
    }
    if (listen) {
      container.append(...switchRow("voice-talk", VOICE_WORDS.talk, VOICE_WORDS.talkNote, current.talk, (on) => change({ talk: on })));
      container.append(el("p", VOICE_WORDS.micExplain, { class: "hint", id: "voice-privacy" }));
    }
    container.append(el("p", VOICE_WORDS.offNote, { class: "hint" }));
    if (speak && current.readAloud) {
      const which = el("select", undefined, { id: "voice-which" });
      which.append(el("option", VOICE_WORDS.usual, { value: "" }));
      let voices;
      try {
        voices = globalThis.speechSynthesis.getVoices?.() ?? [];
      } catch {
        voices = [];
      }
      for (const voice of voices) {
        which.append(el("option", `${voice.name} (${voice.lang})`, { value: voice.voiceURI }));
      }
      which.value = voices.some((voice) => voice.voiceURI === current.voice) ? current.voice : "";
      which.addEventListener("change", () => change({ voice: which.value }));
      const speed = el("select", undefined, { id: "voice-speed" });
      for (const name of SPEEDS) speed.append(el("option", SPEED_LABELS[name], { value: name }));
      speed.value = current.speed;
      speed.addEventListener("change", () => change({ speed: speed.value }));
      const row1 = el("p");
      row1.append(el("label", VOICE_WORDS.which, { for: "voice-which" }), " ", which);
      const row2 = el("p");
      row2.append(el("label", VOICE_WORDS.speed, { for: "voice-speed" }), " ", speed);
      container.append(row1, row2);
    }
    container.append(status);
  }

  draw();
  const refill = () => {
    if (container.isConnected && !container.hidden && container.querySelector("#voice-which")) draw();
  };
  globalThis.speechSynthesis?.addEventListener?.("voiceschanged", refill);
}
