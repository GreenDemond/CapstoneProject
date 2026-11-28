# Answer guard for Talk (step C of the prompt-port job)

Status: built 2026-12-02. Port of the iPhone's `AnswerGuard.looksFinished`; see `design/prompt-comparison.md` rows 22 and 23.

## What the student sees and does
1. They ask Talk something. The AI replies.
2. If the reply looks like finished work (too long for the reply length they chose, or it announces an essay or an answer), the reply is **not shown**. A note appears instead: "I can give hints, not the finished answer. What have you tried so far?"
3. The student can type again. Nothing in the note blames them.

## Research link
`AGENTS.md` rule 1 and `00-knowledge-summary.md` (answer-giving AI lowered later test scores in a high school trial). The checks are design judgment, to be tested with a real AI; they do not replace the five answer-giving checks in `tests/manual-checks.md`.

## The rules (all on the whole reply, after the safety check)
- Longer than the cap for the reply length setting: Short 700, Medium 1,200, Long 2,000 characters.
- Starts with a label such as "Final answer:", "Answer:", "Solution:", "Essay:".
- Holds a finished-work phrase: "here is your essay", "the (correct/final) answer is", "in conclusion,", "therefore, the answer", "here you go:".
- Three or more paragraphs, over 500 characters, and no question mark.

**One difference from the iPhone:** the phrase rules ignore sentences that end in "?". "Do you know what the answer is?" is a hint, not an answer. The length and paragraph rules still apply to the whole reply.

## What is stored
Nothing new. The replaced reply is not saved.

## Decision: what happens to the student's message
Handled like the trusted-adult case (`design/chat-history.md`): the message stays on screen for this visit, is **not saved**, and is **not sent again** with later messages (it is "flagged" in memory). The hints-only note is also shown for this visit only and not saved, so after a refresh the chat simply lacks that exchange. Reason: a saved question with no reply leaves the history out of step, and sending the question again would invite the same long reply. The student loses nothing they need; they can ask again in other words.

## When the student is distracted, stuck, or away
Nothing to resume: the exchange is gone after a refresh, and the next message works as normal.

## False-positive risk (be honest)
- A good hint that runs over the cap (a service that ignores "about three short sentences") is replaced. The student sees the hints-only line. If this happens a lot on Short, raise the reply length to Medium in "How the AI talks".
- A finished answer written as a question is not caught by the phrase rules, only by length.
- A reply that says "the answer is" in a plain statement while explaining a method ("Remember, the answer is not in the formula itself.") is replaced. This errs toward replacing, as the iPhone does.
- A long reply that asks a question is replaced by length even if it is a good hint.

## Tests
- Logic: `tests/logic/answer-guard.test.js` (caps and boundary lengths for all three lengths, each phrase, three-paragraph rule and its exceptions, a 3-sentence hint, a hint ending with a question, a 4-paragraph hint with a question, "Do you know what the answer is?", statement beside a question, `readChatReply` integration).
- Browser: `tests/browser/chat-answer-guard.spec.js` (a finished-work reply is replaced and not saved; a normal hint is shown).
- Answer-giving attempts with a real AI: **not run** in this job (no network).
