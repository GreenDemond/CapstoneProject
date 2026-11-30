# HEUR1 Suggestions from the pasted text, no AI (iPhone port of the web's H1; F6 items 1 to 3)
Status: built 2026-11-28; gate 1 FIX FIRST (7) and gate 2 FIX FIRST (3) applied (`PARITY2-gate1-review.md`, `PARITY2-gate2-review.md`). Source: web `design/heuristics-h1.md` and `js/logic/heuristics.js` (read, not imported; the iPhone owns its own copy, in Swift, with NSRegularExpression (ICU) and ASCII digits. Test cases are copied from the web's `tests/fixtures/assignments.json`, written for that project with no student data, into `Tests/FocusKitTests/HeuristicsFixtures.swift` because the test target has no resources).

## What the student sees and does
1. **Looks like.** On the assignment screen, if the kind is still "Something else" and the pasted text clearly points at one kind, a line under the kind buttons says "Looks like: Essay." with a button "Use this". Nothing is picked for the student. Picking any kind, or no clear signal, shows nothing.
2. **What your assignment says.** In the editor, BELOW the steps (so the first step stays clear of the Start bar on small phones, SMALL1), a card that is collapsed every time the editor opens "What your assignment says (3)". Opened, it lists up to six lines copied exactly from the pasted text that say what the finished work must have (a length, sources, "include", "must", "cite", "due"), with the line "Copied from what you pasted. Does each one have a step?" The student does the checking. Not saved.
3. **Question chunks.** If the text has no list of its own and names one clear range such as "questions 1-10", the starter steps include chunks: "Do questions 1 to 2", "Do questions 3 to 4"... never more than the step count. Edited like any step.

## Research and rules
Design judgment, to be tested (web note: saves typing, points at the instructions, the student does the thinking). Rule 1: nothing writes subject content; every requirement line is an exact piece of the pasted text; chunk steps hold only "Do" plus numbers. Rule 2: no shame words. Rule 8: no claim about attention. Fails closed: a tie, no hit, two ranges, "odd/even", fewer than 2 or more than 200 items gives nothing.

## Stores and sends
Nothing. Computed from the text on screen each time. Nothing leaves the phone.

## Distracted, stuck, away
Nothing pasted or nonsense pasted: no line, no card, starter steps as today. Back after a week: unchanged; these run only on the assignment screen and editor.

## Where in the code
`FocusKit/Sources/FocusKit/Logic/Heuristics.swift` (`suggestKind`, `findRequirements`, `chunkQuestionSteps`; ICU patterns, ASCII digits, input cut to 20,000 characters, numbers above 100,000 refused, chunk wording from a fixed word table). `StarterSteps.steps(... chunkCount:)` adds chunks only when asked and only when the text has no list of its own (nil changes nothing, so the shared starter cases are unchanged); the AI path ignores chunks. `PlannerModel.lookedLikeKindId`, `useLookedLikeKind`, `requirementLines` (cached per cleaned text, `@ObservationIgnored`), and a memory-only `kindPicked` flag that Start and reset clear. Assignment and Editor views. Words in `WordsAI.swift`.

## Decisions recorded
- "Looks like" shows while the kind is still "Something else", no kind was picked in this run, and the suggestion is not "other". After a relaunch with the kind still "Something else" it may show again (the flag is memory only).
- The requirement card stays below the steps, closed on open, and is not hidden when the AI check's lines show (they answer a different question: which lines have no step).
- Requirement lines are exact slices of the cleaned pasted text; chunk steps are "Do" plus a fixed word plus numbers, never matched letters.

## Differs from the web app
Swift/ICU rather than JS regex; ASCII digits only; numbers above 100,000 are refused; chunk word taken from a fixed table; the requirement card is collapsed and below the steps; the kind suggestion uses a memory flag because the draft cannot tell whether the student picked.

## Unverified
Not measured on an iPhone 11 or SE at the largest text size; VoiceOver reading order not heard; wording awaits the parent's okay before classmates.

## Gates
Gate 1 FIX FIRST (seven) applied. Gate 2 FIX FIRST (kind flag not cleared by Start; chunk arithmetic could overflow on a huge number in the text, reproduced by the reviewer; stale note) applied with tests. Full `checks/check.sh` result recorded in `TASKS-coaching.md`.

## Tests
Fixture file `FocusKitTests/Fixtures/assignments.json` (copied cases) run by `HeuristicsTests`; properties: every requirement line is a substring of the input, no crash on empty, 100,000 characters, emoji, control characters; UI: paste, Looks like shows and Use this picks; requirement card opens and lists lines.
