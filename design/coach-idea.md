# Coaching move 2: Give me an idea (web)

Port of the iPhone's `StepCoach.idea` (`ios/FocusKit/Sources/FocusKit/AI/StepCoach.swift`, `PlannerModel.giveIdea`; words in `WordsAI.swift`). Shared logic in `js/logic/coach-move.js` (`buildIdeaBody`, `readIdeaReply`, `placeIdea`), network `askIdea` in `js/ai-direct.js`, screen in `js/screens/steps-editor.js`. Ported WITHOUT the learner record or course facts (C9 is not in this job).

## What the student sees and does

1. In the steps editor ("Write my steps" or "Change my steps"), under Add a step, a button **Give me an idea**. With a helper ready, a line under it says what is sent.
2. One tap sends the pasted assignment (cut to 1,000 characters), the kind label, the class (if typed) and the steps written so far, each quoted as information only, with the iPhone's step rules.
3. ONE idea shows: "An idea from the AI: <step>" with **Use it** and **No thanks**. Use it puts the step in the first empty box (or a new box at the end) and moves focus there; the student can change it. No thanks removes it. Nothing is added without a tap.
4. The AI reply must pass the same process-step check as Suggest some to start (starts with a doing word, under 20 words and 200 characters, no finished-work phrases, no worked result). If any returned line fails, or the idea is one the student already has, there is no idea.
5. No helper, a failure, an empty reply, a failed check, or no assignment text: no suggestion and a calm line. With no assignment text the line asks for it, and nothing is sent.
6. The AI answers TRUSTED_ADULT: the trusted-adult line shows.

Difference from the iPhone: its fallback with no AI is the next starter step. The brief for this job says no suggestion and a calm line, so the web does that. The kind is not required (own steps have none); the AI then sees "Kind of work: Something else", as the iPhone does for no kind.

## Research

Design judgment, to be tested. The student still writes the plan (T5, P1): the app offers one step at a time, a step is added only after a tap, and the student can edit it. Support for self-written steps: `00-knowledge-summary.md`.

## What it stores

Nothing. The idea is in memory until used or dismissed. A used idea is an ordinary typed step (saved only when the student presses Start, as before).

## What leaves the device (T8, draft row to confirm)

When the student taps Give me an idea and a helper is ready: the assignment text (<=1,000 chars), kind label, class (<=40), the student's steps so far (each <=200), plus fixed rules.

## Distracted, stuck, back after a week

- Leaving the editor cancels a call in flight and drops the idea; a late reply is ignored.
- A double tap makes one call (the button is replaced by the thinking line).
- Typing while waiting is kept (the draft is state, not the screen).
- Nothing is stored, so a week away changes nothing.

## Student-visible wording (for the parent's okay)

- Give me an idea
- Under the button (helper ready): "The assignment, the kind of work, the class and your steps so far are sent to {helper}."
- Thinking of a step...
- An idea from the AI: {step}
- Use it / No thanks
- Calm line: "No idea came this time. Your own small first step is a good place to start."
- No assignment text: "Paste the assignment first, then I can give an idea."
- List full: "Your list is full, so there is no room for this one."
- Paste screen privacy line, when a helper is ready: adds "A button that asks the AI says what it sends."
- Trusted adult: "If something serious is going on, please talk to an adult you trust."

## Fixed fallbacks

No helper or key; HTTP, network, timeout; unreadable body; empty reply; any returned line that is not a process step; the idea already in the list; no assignment text. All show a calm line, never an error.

## Stage 1 review

- Breaks a rule? No (hints not answers: a step is a thing to do and passes the process check; no shame; nothing stored).
- Conflicts with DECISIONS? T8 draft row at the end. T1, T3, T11 fine.
- A listed trap? No.
- Student does the thinking? They choose and edit; one idea at a time, not a list.
- Seconds, one thing on screen? One button, one idea.
- Small enough? Yes.
