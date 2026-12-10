# Coaching move 3: split nudge question (web)

Port of the iPhone's C2 (`ios/design/slices/C2-split-nudge.md`; `coach.moves.splitNudge` in `ios/Shared/content.json`). Logic: `MOVES.splitNudge`, `nudgeKey`, `canAskNudge`, `nudgeFacts` in `js/logic/coach-move.js`; screen: `js/screens/steps-editor.js`.

## What the student sees and does

1. Unchanged: when a typed step may hold two jobs, the editor shows "This looks like more than one step. Split it?" with **Split step N** and **Keep step N as one**.
2. New: when a helper is ready, a small button **Ask me a question about step N** sits on that line, with "This step is sent to {helper}." Nothing is sent while typing or until the tap.
3. One tap replaces the line with the AI's one short question about the step (under 15 words, starts Is / Does / Do / Would / Could / Can, so the two buttons answer it). The AI never rewrites the step or offers words for a part. Split and Keep work as before.
4. One call per step text per visit to the editor (the same words with other case or spacing count as the same). Changing the step's words shows the fixed line again.
5. No helper, a failure, NOTHING, or a reply that fails the checks: the fixed line stays; no message. TRUSTED_ADULT: the trusted-adult line replaces the line.

Differences from the brief and the iPhone:
- The brief says the nudge line "is" the AI's question when a helper is ready. The iPhone's shipped C2 asks only on a tap, so half-typed text is never sent while typing. The web does the same.
- The iPhone fixed line is "This looks like two steps. Split it?". The web's existing line, "This looks like more than one step. Split it?", is kept (its tests pin it); `fallbackLine("splitNudge")` equals it (tested).
- The web has no step ids, so "once per step" is once per step text per editor visit, with a ceiling of 12 asks.

## Research

Design judgment, to be tested (the iPhone slice cites `research/07-ai-coaching.md`: questions over instructions). The student decides; the app never splits for them.

## What it stores

Nothing. Questions are in memory for this editor visit and dropped when the editor closes or opens again.

## What leaves the device (T8, draft row)

After the tap only: the step text (<=200 characters) and fixed rules.

## Distracted, stuck, back after a week

- Leaving the editor cancels a call in flight; a late reply is ignored.
- Editing the step while waiting: the question no longer matches the text and is not shown.
- Double tap: one call.
- Nothing stored, so a week away changes nothing.

## Student-visible wording (for the parent's okay)

- Ask me a question about step N
- This step is sent to {helper}.
- Thinking of a question...
- (the AI's question, or) "This looks like more than one step. Split it?" (existing)
- Trusted adult: "If something serious is going on, please talk to an adult you trust."

## Fixed fallbacks

No helper or key; HTTP, network, timeout; unreadable body; empty reply; two lines; a statement; over 15 words; a wrong first word; a word of 5+ letters not in the step or the allow list ("Is Paris the capital?"); finished-looking text: the existing fixed line stays.

## Stage 1 review

- Breaks a rule? No. Question only; no shame; nothing stored.
- Conflicts with DECISIONS? T8 row at the end of the job.
- A listed trap? No.
- Student does the thinking? Yes: they answer by choosing Split or Keep.
- Seconds, one thing at a time? A small button on a line that already shows.
- Small enough? Yes.
