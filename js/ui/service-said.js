// The quiet "What the service said" view under a failure line (design/out-of-turns.md).
// Plain text only (textContent). Nothing is stored; it goes away when the line it sits in is replaced.
import { SAID_SUMMARY } from "../logic/service-failure.js";

// A closed <details> with the HTTP status and the service's message. detail: { status, message }.
export function serviceSaidNode(detail) {
  const node = document.createElement("details");
  node.className = "service-said";
  const summary = document.createElement("summary");
  summary.textContent = SAID_SUMMARY;
  const status = document.createElement("p");
  status.textContent = `Status: ${detail.status}`;
  const message = document.createElement("p");
  message.textContent = `Message: ${detail.message}`;
  node.append(summary, status, message);
  return node;
}

// Sets a message's text, then adds the view when a failure result carries a status. Setting the text first
// means any older view inside the same element is replaced with it.
export function setTextWithSaid(node, text, detail) {
  node.textContent = text;
  if (detail && typeof detail.status === "number") {
    node.append(serviceSaidNode(detail));
  }
}
