# Design: What the app remembers, grouped, with who wrote it (M4)

Follows the iPhone app: `ios/design/slices/M4-what-the-app-learned.md`, `MEMORY-plan.md` section 5, `ios/App/FocusApp/RememberedView.swift`, `Words.swift` (remembered* lines). Builds on slices 0, 1 and 3 (`design/memory-0-record.md`, `memory-1-selector.md`, `memory-3-feedback.md`). It extends the existing screen from `design/looking-back-w6.md` and `design/intake-saved.md`; it does not replace it.

## What the student sees and does
Me, then **What the app remembers** (also reachable from What I did). Same screen as today, with these changes:
1. The intro now reads: "This is everything the app has saved about you, on this device only. The AI sees only a few of these lines at a time, and only ones that fit what you're doing. Delete anything you like."
2. Every group the web already listed stays, with the same headings and the same per-line **Delete**: Thoughts I parked, What I wrote after reading or studying, Did that help?, Steps I used for a class, How long a block felt, How I like to work, My answers about my week, Notes from My profile, Steps I finished.
3. Each line says who wrote it: **You wrote this** (typed by the student: thoughts, recall answers, reflections, notes), **You chose this** (a tapped answer in How I like to work), or **The app noted this** (an app summary: Did that help? marks, steps kept for a class, block-length answers). A pattern the student confirmed counts as theirs.
4. Any other line the record holds is shown too, so nothing the app keeps is out of view: Things I told it, Reflections, Patterns, Settings, Classes (the iPhone's names). The web writes none of these today except the note lines, which already show under Notes from My profile and are not listed twice. Each has **Delete**; a deleted line's id is remembered so a writer cannot put it back.
5. A **Ratings** group appears once the student has rated an AI line. It lists only the moves with ratings, with plain names, for example "Stuck question: Helped 2, Meh 1, Not this 0" and "Talk replies: Helped 0, Meh 0, Not this 1". One button, **Clear my ratings**, asks once ("Clear all your ratings?", "Yes, clear them", "No, keep them"); it removes only the ratings and so puts the AI's question first again. A line under the list says so.
6. If a delete cannot be saved, the line stays and the screen says "That didn't delete. Try again." (as before).
7. **Delete all of this** now also removes the record (lines, ratings and the deleted-id list). Empty screen: "Nothing yet. As you use the app, the things you save will show up here."
8. Nothing here is a chart, a score or a streak.

## Differences from the iPhone (on purpose)
- The web keeps its own group names and its one-line class entry ("History: step / step"), because existing screens and tests rely on them. A class line is not split into a heading with a list.
- Per-line Delete does not ask first, as on the web today (the iPhone asks once). Clear my ratings and Delete all of this do ask.
- Notes: the web's note lines mirror My profile notes (slice 0); one list shows them, and deleting one removes the note and its line.

## Research link
`MEMORY-plan.md` section 5: the open learner model, so there is never a hidden profile (AGENTS.md rule 5). Design judgment for the grouping and words.

## What it stores
Nothing new. It reads and deletes what slices 0 and 3 store, and the existing sections. The deleted-id list (ids only, at most 200) lives in the `learner` section.

## What leaves the device
Nothing.

## Distracted, stuck, back after a week
The screen only shows and deletes. A deleted line stays deleted after a refresh. Away a week: nothing is added or changed by the gap.

## Review (AGENTS.md)
- Breaks a rule? No. Rule 5 (student owns their data): every line can be seen and deleted. Rule 2: no counts of missed days, nothing resets. A grep test checks the new words for shame, praise and score words.
- Conflicts with `DECISIONS.md`? No. Trap list? No.
- Student does the thinking: yes, the screen decides nothing.
- Small: one wording module, one set of additions in `js/screens/looking.js`.

## For PROGRESS.md
- What the app remembers: grouped with "who wrote it" labels (You wrote this / You chose this / The app noted this), every kind of record line shown with its own Delete (the id is remembered), a Ratings group with plain names and "Clear my ratings" (asks first), a longer intro saying the AI sees only a few lines. Delete all of this also removes the record.

## For DECISIONS.md
Change-log row: 2026-11-29 | What the app remembers grouped with who-wrote-it labels, record lines shown and deletable, Ratings group with Clear my ratings (MEMORY-4) | Parent: "do we have all of the coaching updates from the iphone app? ... lets do those" | Parent. No T8 change.

## For tests/manual-checks.md
1. Me, What the app remembers: each line has a small "You wrote this", "You chose this" or "The app noted this" next to its Delete. The intro says the AI sees only a few of these lines at a time.
2. Rate an AI line (Stuck question or Talk). Come back: a **Ratings** group lists "Stuck question: Helped 1, Meh 0, Not this 0" or similar. Press **Clear my ratings**, then **No, keep them**: nothing changes. Press it again and **Yes, clear them**: the group goes.
3. Add a note in My profile and Save: it is listed under Notes from My profile with "You wrote this". Delete it: it goes, also from My profile.
4. **Delete all of this**, **Yes, delete it all**: the screen says "Nothing yet...". Rate nothing; reload: still empty.
