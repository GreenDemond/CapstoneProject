# Design: saving "How I like to work"

Follows the iPhone app: `FirstGuess.swift` (short = 12, long = 25), `MeModel.swift` (`learnedCountdownMinutes() ?? firstGuess?.countdownMinutes`), `RememberedView.swift`.

## What the student sees
1. Taps through "How I like to work" as before. Each tap is saved on this device at once. The start screen says: "Your answers are saved on this device only. You can delete them in What the app remembers." If the browser cannot save, the card says so in one line.
2. Reopening the screen after a refresh starts at Start with the saved picks already in place; the card shows them and Change still works.
3. Starting a work session: the countdown starts at 12 or 25 minutes from the "Work block to try first" pick. If the student's own "Did that time feel about right?" answers point to a length, that wins (same as iPhone). "Not sure" and no answer change nothing. The student can still pick any length. This is a starting pick only; nothing is called a result or a label.
4. What the app remembers shows a "How I like to work" group, one line per saved answer (for example "Work block to try first: Longer (about 25 minutes)"), each with Delete. "Delete all of this" (with its existing "Yes, delete it all" second step) removes them too.

## Stored
`intake` section in `focusapp.v1`: `{sound, block, pull, restart}`, each a value the question offers. Nothing else, nothing sent anywhere (no T8 change). Saved from this app's own tap options only.

## Save a copy
Carried. The web copies similar small answers (the block-length answers, did-that-help marks) and the iPhone keeps its picks with its settings, so a copy that lost them would surprise a student who loads it. Loading checks each answer against the offered options; junk is dropped; a non-object `intake` makes the file "damaged".

## Distracted, stuck, away a week
Nothing nags. Answers just sit there. Damaged or old saved data (wrong type, unknown values) loads as "no answers". Back after a week: countdown rule is unchanged, learned answers older than 30 days no longer count, so the intake pick applies.

## Review (AGENTS.md)
- Breaks a rule? No. Hints/shame/diagnosis: the picks are about work style, no diagnosis, no verdict. Stays on device, listed and deletable (rules 4, 5).
- Conflicts with DECISIONS.md? No. Trap list: no prediction claim; the text still says "only a first guess".
- Student does the thinking: yes, the picks are theirs and still overridable.
- Small: yes.

## For PROGRESS.md
- "How I like to work" answers are saved on the device, set the starting countdown (only when "about right?" answers have nothing to say), are listed in What the app remembers with Delete, and travel in Save a copy.

## For DECISIONS.md
Change-log row: 2026-11-29 | "How I like to work" answers saved on the device; used only as the starting countdown; deletable; included in Save a copy | iPhone parity, approved by the parent | no T8 change (nothing leaves the device).

## For tests/manual-checks.md
Replace step 8 of "How I like to work" (it says answers are kept only while the page is open) with the steps below.
1. Open How I like to work, answer all four (choose "Longer (about 25 minutes)"), refresh the page. Open it again: the card shows your picks.
2. Start a piece of work, turn on "Show a countdown": it starts at 25:00. Tap "12 minutes": it changes.
3. Me > What the app remembers: a "How I like to work" group lists four lines. Tap Delete on one: "Deleted." and the line goes. "Delete all of this" > "Yes, delete it all" removes the rest.
4. Save a copy, delete the answers, load the copy: the answers come back.

## Fix 2026-11-29: the saved picks were not shown
The parent was not sure the changes persisted. They did (the answers were in storage), but after a reload the screen opened on Start with none of them visible, and the first test pressed Start again and only checked storage. Now the screen opens on **My first guess** whenever any answer is saved, with Change on each line, a note that the answers are saved on this device only, and **Go through the questions again**. With none saved it opens on Start. `focus-intake.spec.js` "Close leaves nothing behind" is now "Close keeps what was answered" (changed on purpose: it was written before answers were saved).

