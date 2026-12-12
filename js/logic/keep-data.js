// Keeping the student's data safe (design/keep-data-safe.md): the words for what the browser says about keeping this
// data, and for adding the app to a home screen. Pure logic: no browser calls here.
//
// Nothing here blames the student or counts anything. The browser decides whether to keep the data; the app only asks.

// state: "kept" (the browser agreed to keep it), "not-kept" (it did not, or has not yet), "unknown" (this browser cannot say).
export function keepLine(state) {
  if (state === "kept") {
    return "Your browser has agreed to keep your steps and answers on this device.";
  }
  if (state === "not-kept") {
    return "Your browser hasn't agreed to keep your steps and answers yet. It usually will once you've used the app a few times.";
  }
  return "This browser can't say whether it will keep your steps and answers.";
}

export const SAVE_COPY_LINE = "A saved copy below is the one sure way to keep them if a browser ever clears its storage.";

// Which kind of device this is, from what the browser reports. Only used to choose which words to show.
// userAgent: navigator.userAgent. standalone: the app is open from the home screen. touchPoints: navigator.maxTouchPoints.
export function describeDevice({ userAgent = "", standalone = false, touchPoints = 0 } = {}) {
  const ua = String(userAgent);
  // An iPad can report itself as a Mac, so a Mac with a touch screen is treated as an iPad.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  const firefox = /Firefox|FxiOS/.test(ua);
  // Safari proper on iOS: not Chrome, Firefox, Edge or Opera, which have their own menus.
  const safariIos = ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return { ios, firefox, safariIos, standalone: standalone === true };
}

// What to say about adding the app to the home screen.
// device: from describeDevice. canPrompt: the browser offered its own "install" prompt (Chrome and Edge do).
// Returns { line, action } where action is "install" (show an Add button), "none".
export function installAdvice(device, canPrompt) {
  if (device.standalone) {
    return { line: "This app is on your home screen.", action: "none" };
  }
  if (canPrompt) {
    return { line: "You can add this app to your home screen. It then opens like any app, and your browser is more likely to keep your steps.", action: "install" };
  }
  if (device.safariIos) {
    return { line: "To add it to your home screen: tap the Share button in Safari, then Add to Home Screen. On an iPhone this also stops Safari from clearing your steps after a week away.", action: "none" };
  }
  if (device.ios) {
    return { line: "To add it to your home screen, open this page in Safari, tap the Share button, then Add to Home Screen.", action: "none" };
  }
  return { line: "Your browser's menu may have an option to install or add this app to your home screen.", action: "none" };
}

// The small note on the Today screen: only in Safari on an iPhone or iPad, not yet added, and not hidden.
export const HOME_HINT_LINE = "Add this app to your Home Screen to keep your steps safe: tap Share, then Add to Home Screen.";
export const HOME_HINT_HIDE = "Hide this note";
export const HOME_HINT_MORE = "More about this";

export function showHomeHint(device, hidden) {
  return device.safariIos && !device.standalone && hidden !== true;
}

// Whether the quiet "ask to keep my data" call is made on its own. Firefox shows the student a permission popup for
// it, so there it is only made when the student presses the button.
export function askAutomatically(device) {
  return !device.firefox;
}

export const ASK_BUTTON = "Ask my browser to keep my data";
export const INSTALL_BUTTON = "Add to my home screen";
export const KEEP_HEADING = "Keep my steps safe";
