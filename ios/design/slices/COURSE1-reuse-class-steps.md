# COURSE1 "Use my <class> steps from last time", no AI (web course memory)
Status: built 2026-11-28; gate 1 FIX FIRST (7) and gate 2 applied. Source: web `design/course-memory.md`.

## What the student sees and does
1. On the assignment screen, when the student has typed a class and the phone holds a course line for that class (the kept steps from an earlier assignment, up to eight), a button "Use my <class> steps from last time" shows under the class box.
2. Tapping it opens the editor with those steps, labelled "Your steps from last time", to change. Nothing is written for the student. Not tapping changes nothing.
3. Works with no AI. Deleting the line in "What the app remembers about me" removes the button (a deleted line is never used).

## Research and rules
Design judgment, to be tested. The student's own earlier steps, not the app's. Rule 6 and rule 7 untouched. The steps may include ones an AI suggested earlier (a course line can hold them); the label says "from last time", not "yours", to stay honest.

## Stores and sends
Nothing new. Reads the existing course line (`LearnerRecord`); nothing leaves the phone.

## Counting
Steps reused count as "from a suggestion" in What I did (the student did not write them this time), so the two lines stay honest. `Draft.suggested = true`; only the draft flag is tested, not the saved value after Start.

## What a course line holds (read from the code)
`"<Kind label>: step / step / ..."`, cut to 300 UTF-16 units, at most eight steps, written once per finished assignment with a class. A step that held " / " reads as two; a line at the limit may end in a cut step, so the last piece is dropped. The label says "from last time, they may be a little different".

## Where in the code
`FocusKit/Sources/FocusKit/Logic/CourseSteps.swift` (`steps(from:)`, `latest(forClass:in:)`, class matched trimmed and case-folded); `PlannerModel.courseSteps` (a closure set by `AppModel` from the record, NOT the AI's `recordLines` selector), `lastTimeSteps`, `useLastTimeSteps()` (its own import, not `importSteps`, so the editor does not say "Suggested by the AI"); `Draft.reusedFromClass` (persisted, lenient decode, cleared when steps are made another way); Assignment view button and the existing replace question (`.lastTime`); Editor label.

## Decisions recorded
The button does not need assignment text. It shows only on the assignment screen, with a class typed and a line for it. A deleted line is gone from `entries`, so the button hides.

## Differs from the web app
The web restores steps directly from its course memory; here the line is a short text, so steps are approximate and the label says so.

## Unverified
No UI test for the button and the replace question (needs a finished assignment with a class); covered by unit tests of the planner path.

## Gates
Gate 1 FIX FIRST (seven) applied; gate 2 raised only note updates for this item.
