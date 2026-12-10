# PARITY1 Two fixes the web app already has
Status: built 2026-11-28; gate review FIX FIRST (2) applied; full check below. Source: `/Users/hagan/Documents/ben-project/WEB-GAPS-vs-IPHONE-2026-11-28.md` (parent asked for what the web lacks and for the iPhone's own gaps to be queued and fixed).

## What the student sees
1. **Hints that ask are no longer thrown away.** A reply such as "What do you think the answer is? Try the first part." used to be replaced by "I can give hints, not the finished answer" because "the answer is" appears in it. Only in Talk, the phrase rules now skip a short question (under 160 characters, no colon). A reply that is still streaming is read only up to its last full sentence, because "the answer is" may be about to become "the answer is?". The coaching moves keep reading every sentence. The length cap, the three-paragraph rule and the safety word are unchanged and still read the whole reply.
2. **A key help link for Google.** On Add a service, a Google address shows "Open Google AI Studio to get a key" (Google's own page, `https://aistudio.google.com/apikey`, confirmed on Google's API key page). OpenRouter keeps its link. No other address gets one.

## Research and rules
Design judgment, from the web app's `design/answer-guard-talk.md`. Rule 1 (hints, never answers): a finished answer written as a question is still caught by the length cap; a statement beside a question is still caught (tested). The change reduces false positives; it does not remove a check.

## Stores and sends
Nothing new. The link opens Google's page in the browser only when tapped.

## Tests
`AnswerGuardTests` (question not replaced, statement beside a question caught, all-question reply caught by length, `withoutQuestions`), `KeyHelpTests` (Google, OpenRouter, other host, look-alike host). Real model: run `checks/phone-ai-eval.sh` before and after to see that no reply that gave an answer now gets through (the five answer-giving prompts in the case file).

## Queued from the same comparison (not built)
TALK1 (Talk knows the assignment and class), KEY1 (reuse a key across services), COURSE1 (use my class steps from last time with no AI), F6 (the web's heuristics, H1, ported). See `TASKS-coaching.md`.

## Gate review (2026-11-28, `PARITY1-gate-review.md`)
FIX FIRST, two must-fix, both applied: (1) the skip did not work while Apple's model streams, because the check ran on growing snapshots; fixed with `partial`, tested with a fake streaming `["What do you think ", "the answer is", "? Try the first part."]` (shown) and `["The answer is", " 42."]` (refused). (2) The coaching moves also call `looksFinished` and would have lost the check; the skip is now an opt-in used by `ChatEngine` only, and `CoachMoveTests` gained `("The answer is 42, right?", .askLine, .fallback(.notProcess))`. Nice-to-have taken: short questions only. Real model: `research/phone-ai-eval/runs/2026-11-29-parity1.md`, 28 replies, no expectation failures, same as before the change.
