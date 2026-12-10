# Coaching move 1: Stuck, "Ask me a question" (web)

Port of the iPhone's C1 (`ios/design/slices/C1-stuck-question.md`; shipped text is `ios/Shared/content.json` `coach.common` and `coach.moves.stuckQuestion`, shape check in `CoachMove.swift`). Ported WITHOUT the learner record: the web's "What the app remembers" is not sent. Shared logic: `js/logic/coach-move.js`. Network: `askMove` in `js/ai-direct.js`; glue: `js/coach-ai.js`.

## What the student sees and does

1. On the Stuck view the first hint is already on screen. Under it (below the "I tried" boxes when those show after two hints) there is a button **Ask me a question**.
2. With an AI helper ready, one tap sends the step (up to 200 characters), the kind label (if the work has one) and, if written, the "I tried" box (up to 300 characters), each quoted as information only. A line under the button says what is sent and to whom.
3. The one question shows under the button ("What ... ?", under 20 words, starts What / How / Which / Where). It never gives the answer.
4. A second tap asks once more for the same step. After two asks the button goes away. A new step starts at zero.
5. No AI helper ready, the AI fails (no network, HTTP error, timeout, empty reply) or the reply fails the shape check: the fixed question shows, never an error and never blame: **What is the very first small thing this step asks you to do?** The button then goes (a second tap would show the same line).
6. The AI answers NOTHING: nothing new shows, the button stays (until two asks).
7. The AI answers TRUSTED_ADULT (any case, "trusted-adult"): the existing line "If something serious is going on, please talk to an adult you trust." shows instead of a question.

Difference from the iPhone: the iPhone hides the button when no AI is available. Here the brief asks for the fixed line when no AI is ready, so the button is always there and gives the fixed question (no network call). The parent may prefer hiding it.
Difference: the web has no "guardrail stop" signal (a service refusal is an HTTP error), so an HTTP error shows the fixed question, not the trusted-adult line.

## Research

`ios/research/07-ai-coaching.md` (questions that prompt the student's own thinking), reached through the iPhone slice. Web support: design judgment, to be tested. Hints stay hints (rule 1): no question may name the answer.

## Checks on the AI's line (all in code, before anything shows)

One line only; no bullets or numbers; under 20 words; ends with "?"; first word what / how / which / where; not over 200 characters; not "finished work" (`answer-guard.js`); no quoted passage of 25+ characters; every word of 5+ letters must come from the step, the "I tried" text, the kind label or the move's short allow list (so it cannot bring facts about the subject); the safety word anywhere means the trusted-adult line; NOTHING (any case, with dots or bold marks) means nothing.

## What it stores

Nothing. The question and the count live in memory for the open step. The "I tried" text is the existing Ask a person box (memory only).

## What leaves the device (T8, draft row to confirm)

Only when the student taps the button and an AI helper is ready: the step text (<=200), the kind label, the "I tried" text (<=300), plus fixed rules. Nothing else; not the assignment, not the learner record.

## Distracted, stuck, back after a week

- Leaving Stuck and returning keeps the question and the count for that step.
- Leaving the step (Done, Drifted, Later, Back to home) cancels a question in flight and resets the count; a late reply is ignored.
- Double tap: one call (the button is off while a call is in flight).
- After a week: nothing was stored; the first tap starts at zero.

## Student-visible wording (for the parent's okay)

- Button: **Ask me a question**
- While waiting: "Thinking of a question..."
- Sent line (no "I tried" text yet): "This step is sent to {helper}."
- Sent line (box open): "This step, and what you wrote under I tried, are sent to {helper}."
- No helper: "No AI helper is set up, so here is a fixed question."  (shown with the fallback line only when no helper is ready)
- Fallback: "What is the very first small thing this step asks you to do?"
- Trusted adult: "If something serious is going on, please talk to an adult you trust."

## Fixed fallbacks

No helper; no key; HTTP error; network error; timeout; unreadable body; empty reply; two lines; a statement; over 20 words; wrong first word; a word not from the step; finished-looking text: all show the fixed question.

## Stage 1 review

- Breaks a rule? No: question only, no shame, no diagnosis, no storage, no praise of effort.
- Conflicts with DECISIONS? T8 gets a draft row (end of this job). T1, T3, T11 respected.
- A listed trap? No.
- Student does the thinking? Yes: the question asks them to start; the app answers nothing.
- Seconds, one thing at a time? One button, one line.
- Small enough? Yes.

## Answer-giving tests

Logic persona tests (`tests/logic/coach-move.test.js`): "just tell me the answer", an essay pasted, another language, nothing written; replies that comply ("The answer is 42"), two lines, statements, over the limit, empty. Real-AI attempts are in `tests/manual-checks.md`; none has been run.
