// The browser side of keeping the student's data safe (design/keep-data-safe.md): asking the browser to keep it, and
// adding the app to a home screen. Nothing is sent anywhere; every call only asks this browser about this browser.
import { describeDevice, askAutomatically } from "./logic/keep-data.js";

let offered = null; // the browser's own install offer (Chrome and Edge), kept until the student presses the button
const listeners = [];

function notify() {
  for (const fn of listeners) fn();
}

// Chrome and Edge say "this can be installed" once, a while after the page loads. Keep the offer for the button.
globalThis.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  offered = event;
  notify();
});
globalThis.addEventListener("appinstalled", () => {
  offered = null;
  notify();
});

export function onInstallChange(fn) {
  listeners.push(fn);
}

// What kind of device and window this is, for choosing words.
export function device() {
  let standalone;
  try {
    standalone = globalThis.matchMedia("(display-mode: standalone)").matches || globalThis.navigator.standalone === true;
  } catch {
    standalone = false;
  }
  return describeDevice({ userAgent: globalThis.navigator?.userAgent ?? "", standalone, touchPoints: globalThis.navigator?.maxTouchPoints ?? 0 });
}

export function canPromptInstall() {
  return offered !== null;
}

// Shows the browser's own install question. Returns "accepted", "dismissed" or "none".
export async function promptInstall() {
  if (offered === null) return "none";
  const event = offered;
  offered = null;
  try {
    await event.prompt();
    const choice = await event.userChoice;
    return choice?.outcome === "accepted" ? "accepted" : "dismissed";
  } catch {
    return "none";
  } finally {
    notify();
  }
}

// "kept", "not-kept" or "unknown".
export async function keepState() {
  try {
    const storage = globalThis.navigator?.storage;
    if (!storage?.persisted) return "unknown";
    return (await storage.persisted()) ? "kept" : "not-kept";
  } catch {
    return "unknown";
  }
}

// Asks the browser to keep this site's data. Chrome, Edge and Safari answer by themselves, from how the site has been
// used, with no popup; Firefox asks the student. Returns the state afterwards.
export async function askToKeep() {
  try {
    const storage = globalThis.navigator?.storage;
    if (!storage?.persist) return "unknown";
    await storage.persist();
  } catch {
    return "unknown";
  }
  return keepState();
}

// Called every time the app starts: a refusal early on (when the site is new to the browser) does not stop a later
// yes. Not in Firefox, where it would show a popup the student did not ask for.
export function askQuietly() {
  if (!askAutomatically(device())) return Promise.resolve("skipped");
  return askToKeep();
}
