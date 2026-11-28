// The quiet "What the AI said" view under the line that says the AI's suggestions were left out
// (design/rejected-steps-view.md). Plain text only (textContent). Nothing is stored. The text is information:
// it is never offered as steps and has no copy or use button.
export const REJECTED_SUMMARY = "What the AI said";
export const REJECTED_NOTE = "This is shown so you can see why the steps were left out. It was not used as steps.";
export const CUT_MARK = "(cut)";

// rejected: { text, cut, reason } as returned by askService.
export function rejectedNode(rejected) {
  const node = document.createElement("details");
  node.className = "rejected-steps";
  const summary = document.createElement("summary");
  summary.textContent = REJECTED_SUMMARY;
  node.append(summary);
  if (rejected.reason) {
    const why = document.createElement("p");
    why.className = "rejected-why";
    why.textContent = rejected.reason;
    node.append(why);
  }
  const pre = document.createElement("pre");
  pre.className = "rejected-text";
  pre.textContent = rejected.cut ? `${rejected.text}\n${CUT_MARK}` : rejected.text;
  const note = document.createElement("p");
  note.className = "hint";
  note.textContent = REJECTED_NOTE;
  node.append(pre, note);
  return node;
}

// Takes any view off (when the student leaves or starts new steps).
export function clearRejected(container) {
  for (const old of container.querySelectorAll(".rejected-steps")) {
    old.remove();
  }
}
