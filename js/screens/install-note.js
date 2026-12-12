// A quiet note on Today for Safari on an iPhone or iPad that has not added the app to the Home Screen
// (design/keep-data-safe.md). Safari clears a website's saved data after about a week away; a Home Screen app is not
// cleared that way. Shown from the second visit (after the welcome note is gone), never on other browsers, and the
// student can hide it for good. Never a page or a popup.
import { loadInstallHintHidden, saveInstallHintHidden, loadWelcomeSeen } from "../storage.js";
import { device } from "../keep-data.js";
import { HOME_HINT_LINE, HOME_HINT_HIDE, HOME_HINT_MORE, showHomeHint } from "../logic/keep-data.js";

export function initInstallNote() {
  const note = document.getElementById("install-note");
  if (!loadWelcomeSeen() || !showHomeHint(device(), loadInstallHintHidden())) return;
  document.getElementById("install-line").textContent = HOME_HINT_LINE;
  const more = document.getElementById("install-more");
  more.textContent = HOME_HINT_MORE;
  more.addEventListener("click", () => document.getElementById("open-me").click());
  const hide = document.getElementById("install-hide");
  hide.textContent = HOME_HINT_HIDE;
  hide.addEventListener("click", () => {
    saveInstallHintHidden(true);
    note.hidden = true;
  });
  note.hidden = false;
}
