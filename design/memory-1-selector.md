# Design: the rule selector (M1)

Follows the iPhone app: `ios/design/slices/M1-rule-selector.md`, `MEMORY-plan.md` section 3.1, `ios/FocusKit/Sources/FocusKit/Logic/LearnerSelector.swift`, and the `sees` rules under `coach.moves` in `ios/Shared/content.json`. Builds on `design/memory-0-record.md` and `design/coach-stuck-question.md`.

## What the student sees and does
Almost nothing new. On the Stuck view, **Ask me a question** works as before. When the AI helper is ready and the app holds lines this question may see, the line under the button grows by one sentence: "This step is sent to <helper>. A few short lines from What the app remembers are sent too." The question itself comes from the same fixed rules and the same checks.
With no helper, nothing is sent and the fixed question shows, as before.

## Which lines (the allow-list, `SEES` in `js/logic/learner-selector.js`)
| Move | May see |
|---|---|
| Stuck question | the newest 2 record lines of kind `pattern` tagged `stuck` or `starting`; the class line for this assignment's class (1) |
| Split-step question | nothing |
| Tidy my question | nothing |
| Setting follow-up | nothing |
| Weekly look-back | nothing (it has no AI part on the web) |
A move with no row, or an unknown move, sees nothing. Obstacle lines (the notes), settings, reflections and ratings are never sent.
- Class line: the web already keeps the steps used for each class (`courses`). The line is made from that entry for this assignment's class (compared without capitals or extra spaces), the kept steps joined by " / ", cut to 300 characters. It is not copied into the record. Another class's line is never used. With no class there is no class line.
- Pattern lines: the web has no writer for them yet (the iPhone writes them from its "check a hunch" move, which the web does not have). The rule is ported so a pattern line the record holds, for example from a later move, is handled the same way. Today most students have none.
- Budget: at most 5 lines and 600 characters of fact text in all (the quoted line as sent), the oldest dropped first. With the current rows the most that can be picked is 3 lines, so the 5-line cap is a ceiling for later rows; the 600-character cap is the one that acts.
- Each line is sent as a fact with its kind as the label, quoted as information only like every other student word (cut at 1,000, quote marks and the "End of the student's preferences" phrase neutralised by the existing `quoted`).
- The lines go after the other facts and before the ask. With no lines the facts are the same array as before, so an empty record sends exactly what is sent today.
- Only pattern lines are the student's own words, so only they widen the words the question may reuse. Class-line words never do, because the kept steps may have come from an AI.

## Research link
`MEMORY-plan.md` section 3: rules first. The reason is the same as for the existing Stuck question: a question that fits the student's own pattern or class is likelier to be useful. Design judgment, to be tested with students.

## What it stores
Nothing new. It reads the record and the course memory.

## What leaves the device
With the student's own AI helper, the Stuck question now also carries up to 3 short lines (at most 600 characters of fact text): the student's own stuck or starting patterns and the kept steps for this class. See the draft T8 row below. Nothing is sent without a tap on **Ask me a question**, and the line under the button says it before the tap.

## Distracted, stuck, back after a week
Unchanged. Away a week: the lines are whatever is saved; nothing about the gap is written.

## Review (AGENTS.md)
- Breaks a rule? Rule 1: the move's reply checks are unchanged and the lines are information, not instructions. Rule 4: the extra lines leave the device only under T8 below, to the student's own helper. Rule 3: no diagnosis can be in the lines (slice 0).
- Conflicts with DECISIONS? T8 wording needs the row below, parent to confirm before classmates use it.
- Trap list? No.
- Student does the thinking: the move still asks one question and never answers.
- Small: one pure module and a few lines in the Stuck code.
- Student can see and delete what is sent: the hint names it before the tap. The "What the AI was told" row (slice 3) shows the exact lines after it; slice 4 shows and deletes them all. Until slice 4, class lines are deletable as "Steps I used for a class".

## For PROGRESS.md
- The Stuck question may use up to 3 short lines from what the app remembers (this class's kept steps, the student's own stuck/starting patterns), quoted, within 600 characters; empty memory sends exactly what was sent before.

## For DECISIONS.md
Change-log row: 2026-11-29 | Rule selector for the Stuck question (MEMORY-1): the allow-list `SEES`, at most 5 lines and 600 characters, quoted as information only; the line under the button says so | Parent: "do we have all of the coaching updates from the iphone app? ... lets do those" | Parent to confirm the T8 row before classmates.
Draft T8 row (parent to confirm before classmates use it): **Ask me a question (Stuck), additional text.** Besides the current step, the kind of work and the optional "I tried" text, the request carries up to 3 short lines from the student's own record, only if the student's own AI helper is ready and only after the tap: (a) the kept steps from the last assignment finished for the same class (up to 300 characters; the student typed or accepted them), and (b) up to 2 of the student's own "pattern" lines tagged stuck or starting (up to 300 characters each; today none are written by the web). At most 600 characters of fact text, each line quoted as information only, labelled "course" or "pattern". Notes, settings, reflections, ratings and chats are never sent with this move. The other moves send no record lines. The line under the button says the lines are sent, and (slice 3) the AI line lists exactly what was sent. They go only to the helper the student chose, never to Ben's or the school's servers.

## For tests/manual-checks.md
1. With an AI helper set up, finish an assignment with the class "History" (one step). Start a new assignment with the class "history", open Stuck: the line under Ask me a question ends "A few short lines from What the app remembers are sent too."
2. Press Ask me a question: a question shows as before.
3. Start another assignment with no class, or the class "Maths": open Stuck: the line is only "This step is sent to ...".
4. With no AI helper: Ask me a question shows the fixed question and sends nothing.
