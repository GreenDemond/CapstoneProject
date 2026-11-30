// The "AI on this device" part of Settings (design/on-device-ai.md). Off until the student turns it on.
// All text is set with textContent.
import { loadDeviceAi, saveDeviceAi, saveDevicePicked, saveDeviceTalk } from "./storage.js";
import { engineLine } from "./logic/device-ai.js";
import { detectEngine, prepareEngine, removeDownload, lastStartProblem } from "./device-ai-engine.js";

let busy = false; // one download or check at a time, whatever is clicked

function make(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  return node;
}

function makeButton(text, id, onClick) {
  const node = make("button", text, { type: "button", id });
  node.addEventListener("click", onClick);
  return node;
}

// Fills the container. changed() is called whenever the on/off setting changes, so the paste screen can update.
export async function renderDeviceAiSection(container, changed = () => {}) {
  container.replaceChildren(
    make("h3", "AI on this device", { id: "device-ai-heading" }),
    make("p", "Optional. It runs inside this browser, and your words stay on this device. It can suggest steps and chat in Talk.", { class: "hint" }),
    make("p", "Checking this device\u2026", { id: "device-ai-line", class: "hint" }),
  );
  const engine = await detectEngine();
  if (!container.isConnected) return;
  const line = container.querySelector("#device-ai-line");
  line.textContent = engineLine(engine);
  if (engine === null) return;

  const status = make("p", "", { id: "device-ai-status", role: "status", "aria-live": "polite" });
  const actions = make("p");
  container.append(actions, status);

  function draw(text = "") {
    const on = loadDeviceAi().on;
    actions.replaceChildren();
    if (on) {
      actions.append(makeButton("Turn it off", "device-ai-off", turnOff));
      if (engine === "gemma") actions.append(makeButton("Remove the download", "device-ai-remove", remove));
    } else {
      actions.append(makeButton("Turn it on", "device-ai-on", turnOn));
    }
    status.textContent = text || (on ? "On. Suggest some to start can use it." : "");
  }

  async function turnOn() {
    if (busy) return;
    busy = true;
    actions.querySelectorAll("button").forEach((b) => { b.disabled = true; });
    status.textContent = "Getting it ready\u2026 This can take a few minutes the first time.";
    const ready = await prepareEngine(engine, (percent) => {
      status.textContent = `Getting it ready\u2026 ${percent}%`;
    });
    busy = false;
    if (ready) {
      saveDeviceAi(true);
      saveDevicePicked(true); // just turned on, so Suggest some to start and Talk use it; their menus can switch back
      saveDeviceTalk(true);
      changed();
      draw("Ready. Suggest some to start can use it.");
    } else {
      saveDeviceAi(false);
      changed();
      draw("It couldn't start on this device. The built-in steps work the same.");
      // A closed "What happened" with the browser's own message, so a problem on one device can be reported.
      const detail = make("details", undefined, { id: "device-ai-detail" });
      detail.append(make("summary", "What happened"), make("p", lastStartProblem() || "No message from the browser."));
      status.append(detail);
    }
  }

  function turnOff() {
    if (busy) return;
    saveDeviceAi(false);
    changed();
    draw("Off.");
  }

  async function remove() {
    if (busy) return;
    busy = true;
    saveDeviceAi(false);
    changed();
    const gone = await removeDownload();
    busy = false;
    draw(gone ? "Removed. It's off now." : "Couldn't remove it. Your browser's site settings can clear it.");
  }

  draw();
}
