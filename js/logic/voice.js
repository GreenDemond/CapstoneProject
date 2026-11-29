// Read aloud and speak-to-type (design/voice.md). Pure logic: no browser APIs, so it can be tested.
// Follows the iPhone app (Words in ios/FocusKit/Sources/FocusKit/Models/WordsVoice.swift), with the
// web differences: no headphone check (a browser cannot tell), and the privacy line says the browser's
// own speech service may do the listening.

export const SPEEDS = ["slow", "normal", "fast"];
export const SPEED_RATES = { slow: 0.8, normal: 1, fast: 1.2 };
export const MAX_SPOKEN_LENGTH = 1000; // characters read aloud at once
export const HOLD_MS = 500; // held at least this long: letting go stops. Shorter: a tap, the next tap stops.

export const VOICE_WORDS = {
  heading: "Voice",
  readAloud: "Read aloud",
  readAloudNote: "The app reads your step out loud when you tap Read this step.",
  talk: "Talk",
  talkNote: "You speak and your words appear in the box. You still press Send or Save.",
  offNote: "With both off, the app makes no sound and shows no microphone.",
  which: "Which voice",
  usual: "The browser's usual voice",
  speed: "Speed",
  speedSlow: "Slow",
  speedNormal: "Normal",
  speedFast: "Fast",
  micExplain: "Your browser may send what you say to its speech service to turn it into text. This app does not record or keep your voice.",
  micOkay: "Okay",
  micNotNow: "Not now",
  micAfterAllowed: "Ready. Press the microphone and talk.",
  micDenied: "The microphone is off for this page. You can turn it on in your browser's site settings, or type instead.",
  micUnavailable: "Talking isn't available right now. You can type instead.",
  micListening: "Listening",
  micTrouble: "I couldn't hear that. Try again, or type instead.",
  micTooLong: "That's the most I can take at once.",
  micLabel: "Microphone",
  micStop: "Stop listening",
  micHint: "Hold to talk. Or tap once to start and once to stop.",
  readThis: "Read this step",
  stopReading: "Stop reading",
};

// What is saved: two switches, the voice, the speed, and whether the privacy line was shown. Anything else loads as the default (everything off).
export function normalizeVoice(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return {
    readAloud: source.readAloud === true,
    talk: source.talk === true,
    micExplained: source.micExplained === true,
    voice: typeof source.voice === "string" ? source.voice.slice(0, 200) : "",
    speed: SPEEDS.includes(source.speed) ? source.speed : "normal",
  };
}

// What is stored: only the settings that differ from the default, so an all-default setting removes the section.
export function voiceToSave(voice) {
  const v = normalizeVoice(voice);
  const isDefault = !v.readAloud && !v.talk && !v.micExplained && v.voice === "" && v.speed === "normal";
  return isDefault ? null : v;
}

export function rateFor(speed) {
  return SPEED_RATES[speed] ?? 1;
}

// Text to read aloud: collapsed whitespace, cut to the limit. Empty text says nothing.
export function spokenText(text) {
  if (typeof text !== "string") return "";
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_SPOKEN_LENGTH);
}

// What the microphone button does with a pointer press or release.
// press: not listening starts it; listening stops it (the second tap).
// release: ends listening only after a real hold, so a quick tap leaves it running.
export function pressAction(listening) {
  return listening ? "stop" : "start";
}

export function releaseAction(listening, startedAt, now) {
  return listening && now - startedAt >= HOLD_MS ? "stop" : "none";
}

// Puts spoken words after what is already in the box. limit is the box's maximum length (0 or less: none).
// Returns { text, cut }, where cut is true when some of the words did not fit.
export function addSpoken(existing, said, limit = 0) {
  const before = typeof existing === "string" ? existing : "";
  const words = typeof said === "string" ? said.replace(/\s+/g, " ").trim() : "";
  if (words === "") return { text: before, cut: false };
  const joined = before === "" || /\s$/.test(before) ? before + words : `${before} ${words}`;
  if (limit > 0 && joined.length > limit) {
    return { text: joined.slice(0, limit), cut: true };
  }
  return { text: joined, cut: false };
}

// The line to show for a recogniser error name. "no-speech" and "aborted" are not problems worth showing.
export function errorLine(name) {
  switch (name) {
    case "not-allowed":
    case "service-not-allowed":
      return VOICE_WORDS.micDenied;
    case "no-speech":
    case "aborted":
      return "";
    case "language-not-supported":
    case "audio-capture":
      return VOICE_WORDS.micUnavailable;
    default:
      return VOICE_WORDS.micTrouble;
  }
}
