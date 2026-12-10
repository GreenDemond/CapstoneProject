# Coaching move 5: Tidy my question (web)

Port of the iPhone's C6 (`ios/design/slices/C6-tidy-question.md`; `coach.moves.tidyQuestion`; `LadderModel.tidy`). The web's Ask a person flow is the same three boxes ("I'm on:", "I tried:", "I don't get:") with Copy my question (`js/screens/work.js`, `askSection`), so a faithful port is possible. Logic: `MOVES.tidyQuestion`, `tidyFacts`, `canTidy` in `js/logic/coach-move.js`.

## What the student sees and does

1. On the Stuck view, in Ask a person (it appears after two hints), a small button **Tidy it** shows when a helper is ready, the "I don't get:" box has words, and fewer than two tidies were made on this step. A line says "Your three lines go to {helper}."
2. One tap sends the three boxes (the step line up to 200 characters, the other two up to 300 each; each quoted as information only, blank ones left out).
3. The result shows as "A tidier way to say it:" and the one line, with **Use this**. Nothing changes until the student taps it. The three boxes stay as they are.
4. **Use this** makes **Copy my question** copy the tidy line instead of the three lines, and says "This one will be copied. Your boxes stay as they are."
5. Typing in any box drops the tidy line and goes back to the student's own words.
6. If the AI cannot tidy it (no helper is the same as no button; HTTP error, network, timeout, empty reply, NOTHING, a failed check): "Your words are unchanged." and nothing else changes. TRUSTED_ADULT: the trusted-adult line.
7. Nothing is saved.

## Checks on the AI's line (all in code)

One line; exactly one "?" and it ends the line; no colon-then-sentence; no quote of 25+ characters; not finished-looking; under 30 words; at most 300 characters; every word of 3+ letters must come from the three boxes or the short connector list (no content words); any digit must be in the student's words; and when "I don't get" has text the line must contain a 4+ letter word from it. So "Is it Rome?" and "Is it 476?" fail. A reply for words the student has since changed is dropped.

## Research

Design judgment, to be tested (the iPhone slice: a clearer question makes asking a person easier, COACH-6). The student's own words are the only content; the app adds nothing.

## What it stores

Nothing.

## What leaves the device (T8, draft row)

After the tap: the three boxes (<=200 / 300 / 300 characters), quoted, plus fixed rules.

## Distracted, stuck, back after a week

- A double tap makes one call (the button is replaced by "Tidying..."); at most two tidies per step.
- Leaving the step cancels a call; a late reply is ignored.
- Editing a box while waiting drops the reply.
- Nothing stored.

## Student-visible wording (for the parent's okay)

- Tidy it
- Your three lines go to {helper}.
- Tidying...
- A tidier way to say it:
- Use this
- This one will be copied. Your boxes stay as they are.
- Your words are unchanged. (fixed fallback)
- Trusted adult: "If something serious is going on, please talk to an adult you trust."

## Stage 1 review

- Breaks a rule? No: rewrite only, no answer, no student data stored, no shame.
- Conflicts with DECISIONS? T8 row at the end. The Ask a person text "nothing is sent anywhere" was a code comment, not on screen; the new sent-line is next to the button.
- A listed trap? No.
- Student does the thinking? The words are theirs; the tool only rewords after a tap.
- Seconds, one thing at a time? One small button.
- Small enough? Yes.
