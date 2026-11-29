// Three small equal buttons under an AI line: Helped, Meh, Not this (design/memory-3-feedback.md). One tap, then
// "Thanks." for that line only. No score and no totals. Nothing here sends anything anywhere.
import { el, button } from "./dom.js";

export const FEEDBACK_LABELS = { helped: "Helped", meh: "Meh", notthis: "Not this" };
export const FEEDBACK_THANKS = "Thanks.";

function thanks() {
  return el("span", FEEDBACK_THANKS, { class: "feedback-thanks gentle", role: "status", tabindex: "-1" });
}

// move: the key stored with the rating. what: the line being rated, for screen readers ("the AI's question").
// rated: this line was already rated (a redraw), so only "Thanks." shows. onRate(rating, move) does the saving.
export function feedbackRow({ move, what, rated = false, onRate }) {
  const row = el("span", undefined, { class: "feedback", role: "group", "aria-label": `Rate ${what}` });
  if (rated) {
    row.append(thanks());
    return row;
  }
  let done = false;
  for (const [rating, label] of Object.entries(FEEDBACK_LABELS)) {
    const one = button(label, () => {
      if (done) return; // a double tap rates once
      done = true;
      onRate(rating, move);
      const message = thanks();
      row.replaceChildren(message);
      message.focus();
    }, "small");
    one.setAttribute("aria-label", `${label}: ${what}`);
    row.append(one);
  }
  return row;
}
