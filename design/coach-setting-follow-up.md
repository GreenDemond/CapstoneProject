# Coaching move 4: setting follow-up (web)

Port of the iPhone's C4 (`ios/design/slices/C4-setting-follow-up.md`; `coach.moves.settingFollowUp` in `ios/Shared/content.json`; `AppModel.startBlockFollowUp`, `BlockLength.namesOnly`). Logic: `MOVES.settingFollowUp`, `followUpFor`, `namesOnly`, `followUpFixed` in `js/logic/coach-move.js`; screen: `js/screens/work.js`.

## What the student sees and does

1. After "Did that time feel about right?" is answered **Shorter** or **Longer** (the web's countdown lengths are 12 and 25 minutes, so Shorter is only at 25 and Longer only at 12), the "Noted." line is followed by one question suggesting the other length, and a small **Got it** button.
2. With an AI helper ready the question is the AI's ("Would you like to try 25 minutes next time?"); until it arrives, "Thinking of a question...". With no helper, or on any failure or failed check, the fixed line shows at once: **Want to try {n} minutes next time?**
3. **About right** and **Skip** get nothing: no question, no call.
4. The question is not saved. Got it, or the next step, or leaving, drops it. It never blocks the step. It does not change the countdown (the existing "Your answers so far point to N minutes" rule is unchanged).

## What the AI sees

Only three lines built by the code, never a student's words: "The block length the student tried: 12 minutes", "How it felt: too short", "The new length to try: 25 minutes" (each quoted as information only). The reply must be one question under 15 words, starting would / could / what / how / which / want / will / do, use only words (3+ letters) from those lines or the short allow list, and name the new length and no other number or size word (one..ten, half, double, hour, seconds). A reply with no number is refused (it could point the wrong way). The safety word shows the fixed line (no student words were sent, so it is not about the student).

## Research

Design judgment, to be tested (the iPhone slice cites COACH-plan COACH-4: asking afterwards what to change turns the questionnaire into an experiment). Not a claim about attention (rule 8).

## What it stores

Nothing. The student's answer was already stored by W12; the follow-up is not.

## What leaves the device (T8, draft row)

After Shorter or Longer, with a helper ready: the length tried, how it felt and the new length. No student text.

## Distracted, stuck, back after a week

- A step change, Got it, or leaving the work screen cancels a call in flight; a late reply is ignored.
- Double answers are impossible (the card goes after one answer).
- Nothing stored, so a week away changes nothing.

## Student-visible wording (for the parent's okay)

- Want to try {n} minutes next time? (fixed)
- Thinking of a question...
- Got it
- Under the question while waiting: "The length you tried and how it felt are sent to {helper}."
- (the AI's question, checked)

The iPhone's button is "Done"; the web already has a **Done** step button, so **Got it** is used.

## Fixed fallbacks

No helper or key; HTTP, network, timeout, unreadable body; empty reply; two lines; a statement; over 15 words; a wrong first word; a word from outside the three lines and allow list; a wrong or missing number; a size word; NOTHING; the safety word: all show the fixed line.

## Stage 1 review

- Breaks a rule? No: no attention or focus claim, no shame, no student text sent.
- Conflicts with DECISIONS? T8 row at the end. 
- A listed trap? No.
- Student does the thinking? A question only; the length is still the student's choice.
- Seconds, one thing at a time? One line under a card that already shows.
- Small enough? Yes.
