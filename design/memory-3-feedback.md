# Design: Helped / Meh / Not this under AI lines (M3)

Follows the iPhone app: `ios/design/slices/M3-feedback.md`, `MEMORY-plan.md` section 4, `ios/FocusKit/Sources/FocusKit/Logic/Feedback.swift`, `Words.swift` (feedback wording). Builds on `design/memory-0-record.md` and `design/memory-1-selector.md`.

## What the student sees and does
1. Under an AI question on the Stuck view, under an AI question in the editor's split-step note, and under each AI reply on Talk (this visit): three small equal buttons, **Helped**, **Meh**, **Not this**. One tap. The three buttons are then replaced by one quiet line, **Thanks.**, for that line only. No score and no totals.
2. There is no row under the app's own fixed lines, the "talk to an adult you trust" line, or a reply that was not shown. In a reopened saved chat, replies are not asked about again.
3. Under the Stuck question, when record lines were sent with it, a collapsed row **From your notes, the AI was told** lists exactly those lines, each as its kind and its words ("pattern: ...", "course: ..."). When none were sent the row is not shown. The row stays until the next question replaces the line.
4. The fallback bias, Stuck question only: if, of the newest five Stuck-question ratings from the last 30 days (at least three of them), more than half are Meh or Not this, then pressing **Ask me a question** shows the app's own fixed question first and makes **no AI call**. A button **See the AI's question** then asks the AI (that tap counts as the ask; the fixed line before it does not use up one of the two asks). When the newest three ratings are all Helped, the AI comes first again (three Helped in a row can never leave a majority of the newest five). Nothing tells the student why.
   - The split-step question already shows its fixed line first (the AI is a tap away), and a Talk reply has no fixed line to fall back to, so neither has a bias.

## Research link
`MEMORY-plan.md` section 4.3: three equal buttons, not a score, because a scale invites judging oneself and a simple honest tap is the supported shape; every answer is equally welcome (AGENTS.md rule 6). Wording follows the iPhone (`Words.swift`). Design judgment for the wording, to be tested with students.

## What it stores
One `feedback` line in the learner record per rating (`design/memory-0-record.md`): text is `"<rating> <move>"`, rating first, e.g. `helped stuckQuestion`, `meh splitNudge`, `notthis chat`. Nothing the student typed and nothing the AI said is stored; a Talk rating names the move `chat` and carries no content. At most 100 ratings are kept per move (newest), so busy Talk cannot push out the Stuck ratings; overall cap 500. Delete everything and Delete all of this remove them.

## What leaves the device
Nothing. Ratings are never put in any request (a test checks every request body of a rating session). The "What the AI was told" row only shows what slice 2 already sent.

## Distracted, stuck, back after a week
- A double tap rates once (the buttons are gone after the first). Leaving the screen after a tap keeps the rating.
- The "Thanks." state survives leaving Stuck and coming back to the same line; a new AI question can be rated again.
- After a week away only ratings from the last 30 days count towards the bias; with fewer than three it does nothing.
- If the browser cannot save a rating, the student still sees "Thanks." and nothing else happens.

## Review (AGENTS.md)
- Breaks a rule? Rule 6 (equal): three buttons with the same class and size, none preselected. Rule 2: no totals, no "you rated N low". Rules 4 and 5: on the device only, visible and deletable in slice 4.
- Conflicts with `DECISIONS.md`? No new T8 row (nothing leaves the device).
- Trap list? No. No streaks, points or comparison.
- Student does the thinking: yes; the bias only changes whether the AI or a fixed question shows first.
- Small: one pure module (`js/logic/feedback.js`), one UI row (`js/ui/feedback-row.js`), a few lines in three screens.
- Each button's accessible name says what it rates, for example "Helped: the AI's question".
- Left out on purpose (as on the iPhone): the optional "why" box, per-move totals on a screen before slice 4.

## For PROGRESS.md
- Helped / Meh / Not this under AI lines on the Stuck question, the split-step question and Talk replies; ratings stored as "<rating> <move>" only; "From your notes, the AI was told" row; the Stuck question shows the fixed question first (no AI call) after mostly Meh/Not this, with "See the AI's question".

## For DECISIONS.md
Change-log row: 2026-11-29 | Ratings under AI lines (MEMORY-3): Helped / Meh / Not this, stored as "<rating> <move>", never sent to an AI; "What the AI was told" row; Stuck-question fallback-first bias (newest 5 ratings in 30 days, at least 3, more than half Meh or Not this) | Parent: "do we have all of the coaching updates from the iphone app? ... lets do those" | Parent. No T8 change.

## For tests/manual-checks.md
1. With an AI helper set up, start own steps, open Stuck, press Ask me a question. Under the question: Helped, Meh, Not this, all the same size.
2. Press Meh: the three buttons turn into "Thanks." Go back to the step and open Stuck again: still "Thanks.".
3. Press Ask me a question again (second ask): the new question has the three buttons again.
4. Repeat until at least three of the last five ratings are Meh or Not this. On a new step press Ask me a question: the fixed question shows with a **See the AI's question** button, and nothing was sent. Press it: the AI's question shows. Rate three Helped: the AI comes first again.
5. In the steps editor write "Read chapter 3 and write a summary", press Ask me a question about step 1, then rate it: "Thanks.". The fixed "This looks like more than one step" line has no buttons.
6. On Talk, send a message: the reply has the three buttons. Open the saved chat later: no buttons under the old replies.
7. Save a pattern-free memory (nothing in What the app remembers except a class from an earlier assignment): the Stuck question for that class shows "From your notes, the AI was told" with "course: ...". With no class: no such row.
