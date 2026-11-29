# Design: the learner record (M0)

Follows the iPhone app: `ios/design/slices/M0-learner-record.md`, `M0b-class-and-courses.md`, `MEMORY-plan.md` section 2, `ios/FocusKit/Sources/FocusKit/Storage/LearnerRecord.swift`. This is the first of four slices that port the iPhone's coaching memory (record, selector, feedback, viewer). The older hand-off called this "not worth porting"; the parent's request of 2026-11-29 overrides that.

## What the student sees
Nothing new on screen in this slice. In the background:
1. Each note saved in My profile ("What got in the way?") is also kept as one short line in a small record on this device. Deleting the note removes its line.
2. Finishing an assignment with a class keeps its steps for that class, as before. That is the web's existing course memory (`courses`). No second copy is written into the record.
3. Delete all of this (in What the app remembers) and Delete everything (in Me) remove the record.

## Research link
`ios/design/slices/MEMORY-plan.md` section 2 and the parent's stance: the record describes conditions, settings, work and outcomes, in the student's own words, never the person. Design judgment, to be tested. No new research claim.

## What it stores
New section `learner` in `focusapp.v1`: `{ entries: [...], deleted: [ids] }`. `deleted` is left out when empty.
- A line: `id`, `kind`, `date` (ISO), `text`, `source`, `tags`.
- Kinds (closed): setting, pattern, obstacle, reflection, course, feedback. The web writes only `obstacle` here (and `feedback` from slice 3). The others exist so a file with them loads, and so slice 2 and 4 can read them.
- Sources (closed): app, student, confirmed. Tags (closed): starting, stuck, drifting, finishing, time, place, sound. A line with an unknown kind, source or date is left out on load; an unknown tag is dropped and the line kept.
- Text is trimmed and cut to 300 characters on creation and on load; blank text writes nothing.
- Caps (newest kept): setting 40, pattern 30, obstacle 200, reflection 26, course 20, feedback 500 (and 100 per move).
- `deleted`: ids of lines the student deleted (ids only, at most 200), so a later writer does not put one back. A damaged list loads as empty and never sets the file aside.
- Obstacle line for a note: id `note-<note id>`, source `student`, text = the note cut to 300 characters, date = the note's day. After every confirmed profile save, at launch and when What the app remembers opens, lines are added for notes that lack one and removed for notes that are gone. Lines with other ids are never touched.
- Course lines: the web already stores "steps I used for a class" in `courses` (label, up to 8 steps, date). Slice 2 reads that. Nothing is copied into the record, so there are not two copies.
- Not ported: the iPhone's `progress` kind (the web has its own finished-step counts and What I did), course counts of Stuck and Drifted taps (the web never counted them), the semantic search (MEMORY-2).
- Never stored: a diagnosis, attention, focus, mood, effort, a name, a school, a teacher, anything the AI said. A test greps the code of `js/logic/learner-record.js` for those words.
- Not in Save a copy for now (the iPhone keeps it in its backup folder). Loading a copy starts the record empty; the note lines come back at the next launch because they follow the loaded notes. Ratings (slice 3) are not carried.

## What leaves the device
Nothing. No network call in this slice (no T8 change).

## Distracted, stuck, back after a week
Nothing the student does can fail. If the browser cannot save the record, the note still saves. A damaged `learner` section loads as an empty record and the next launch rebuilds the note lines.

## Review (AGENTS.md)
- Breaks a rule? Rules 3, 4, 5: no diagnosis stored, on the device only, the student can see and delete every line (slice 4 shows them; until then notes are deletable in What the app remembers, which already lists them).
- Conflicts with `DECISIONS.md`? No. Not on the trap list.
- Student does the thinking: nothing is decided for them.
- Small enough: yes, one pure module, one section in storage, one sync call.
- Honest gap: until slice 4 the record's lines for notes are the same notes already shown in What the app remembers; no line is hidden.

## For PROGRESS.md
- A small learner record (`learner` section) mirrors each My profile note as one line, follows note deletes, loads leniently, and is removed by Delete all of this and Delete everything. Course memory is the existing `courses` (no second copy).

## For DECISIONS.md
Change-log row: 2026-11-29 | Learner record on the web (kinds, caps, closed tags, 300-character lines, deleted-id list); My profile notes mirrored as lines; course memory stays in `courses` | Parent: "do we have all of the coaching updates from the iphone app? ... lets do those" (overrides the older "not worth porting") | Parent. No T8 change (nothing leaves the device in this slice).

## For tests/manual-checks.md
1. Me, My profile: type a note, press Add note, press Save. Nothing else changes on screen.
2. Me, What the app remembers: the note is listed with Delete. Delete it: it goes, and stays gone after a refresh.
3. Add a note and Save, then Me, Delete everything, Yes: the app is empty again.
