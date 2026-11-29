# Class facts for steps (web, parity with iPhone C9)
Follows `ios/design/slices/C9-class-facts-for-steps.md` and `ClassFactsForStepsTests.swift`. Hand-off item 5.

## What the student sees and does
1. On the paste screen the student types a class (for example History) that has steps kept from an earlier assignment (course memory, `design/course-memory.md`).
2. If an AI helper is ticked, the AI privacy line adds: "The steps you used last time for History are sent too." It appears only when the typed class has saved steps, and goes away when the class changes or is cleared.
3. "Suggest some to start" sends the saved steps with the request, quoted as information only, after the assignment and before the ask. The student sees the same editable list as always. Nothing else changes.

## Research link
Same as C9 (`MEMORY-plan` 2.2, 3.1): steps used for a class fit that class. Design judgment, to be tested.

## Choices that match the iPhone
- Which class: only the class typed now (same matching as the offer: case and spaces ignored). Another class's steps are never sent.
- How much: the one saved entry for the class, at most 8 steps, at most 1000 characters in all (the iPhone cuts a fact at 1000).
- Quoting: each step passes through `cleanGuide` (quotes become apostrophes, hidden characters and line breaks removed), so a step cannot close the quote. The instructions are unchanged (`STEP_RULES`).
- Deleted entries: web courses are read from storage at send time, so a class deleted in "What the app remembers" is never sent.
- No class, no saved steps, no AI, or the on-device AI: the request is byte-for-byte what it was (golden tests unchanged).
- Reply check: C9 adds none beyond the existing step checks, so none added here; steps still pass every existing check.
- Not ported: the iPhone's "starting" pattern line (the web has no such record) and the "Suggested by the AI, using steps you kept in History" label (the web already labels the steps "Suggested by an AI: host"). The iPhone's "give me an idea" is not on the web's paste screen.
- On-device AI (`device-ai.js`) left unchanged: small models, short context, and its privacy line says text stays on the device, which stays true.

## What it stores
Nothing new.

## Distracted, stuck, back after a week
Unchanged. A student who never typed a class, or whose class has nothing saved, notices nothing.

## Review checklist
- Breaks a rule? No. Hints only, no shame, no diagnosis. Data leaving the device is disclosed on screen and in the T8 row below.
- Conflicts with DECISIONS? T8 row needs the extension below. Parent confirm before classmates.
- Student still does the thinking? Yes; the list is editable and the AI is only given their own earlier steps.
- Text on screen via textContent. Yes.
- Tested: logic (4 new), browser (main and awkward).

## For PROGRESS.md
- Class facts for steps: with an AI helper, the steps kept for the typed class are sent with "Suggest some to start", quoted, and the privacy line says so. On-device AI unchanged.

## For DECISIONS.md
Change-log row: | 2026-11-29 | Step suggestions also send the typed class's kept steps (parity with iPhone C9) | Parent approved parity list | 
Draft T8 row addition: "Suggest some to start, to the student's own AI helper only, and only when a class is typed that has kept steps: also the text of up to 8 of the steps the student used last time for that class, at most 1000 characters, quoted as information. Shown on the paste screen. Never sent to the on-device AI."

## For tests/manual-checks.md
1. Finish an assignment with class History and one step. Set up an AI helper in Settings.
2. On the paste screen paste text, pick a kind, tick the helper. The privacy line does not mention last time.
3. Type History in Class. The line adds "The steps you used last time for History are sent too."
4. Change the class to Maths or clear it: that sentence goes away.
5. With History typed, press Suggest some to start: steps appear as before.
