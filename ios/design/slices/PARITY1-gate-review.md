# PARITY1 gate review (read-only)
Date: 2026-11-28. Reviewed the uncommitted diff, `swift test` run here: 738 of 738 pass.

**Verdict: FIX FIRST**

## Must-fix
1. **The new rule does not work for Apple's streaming model (confirmed).** `ChatEngine.consume` (`AI/ChatEngine.swift` ~line 112, 133) calls `blocked(latest)` on every snapshot and stops at the first hit. `withoutQuestions` treats text after the last mark as a statement. While "What do you think the answer is" is arriving and the "?" has not yet, the snapshot matches "the answer is" and the reply is refused as `.answerRefused`. The OpenAI-compatible path returns one finished snapshot (`complete`, `OpenAICompatibleModel.swift:287`), so only that path gets the fix. Apple's `streamResponse` (`AppleLanguageModel.swift:47`) yields growing snapshots. Fix: for snapshots before the last, run the phrase rules only on text up to the last sentence mark (drop the open trailing fragment). Run the full check on the final text. Test: a fake model streaming `["What do you think ", "the answer is", "? Try the first part."]` must end in `.finished`, not `.answerRefused`. A second test: `["The answer is", " 42."]` must still end in `.answerRefused`.
2. **Coach moves lose a check they relied on (confirmed).** `CoachMove.check` (`AI/CoachMove.swift:174`) and `StepCoach.isProcess` (`:248`) also call `looksFinished`. For shape `.askLine` the only other rules are one "?" at the end and no colon sentence. "The answer is 42, right?" used to fail on `looksFinished`. It now passes and would show as the tidied question (`LadderModel.swift:189`). The existing table row `"The answer is 42?"` still passes only because shape `.question` checks the first word. Fix: give `looksFinished` a flag, default `false`, and let only `ChatEngine` pass `true` to skip questions. Test: add `("The answer is 42, right?", .askLine, .fallback(.notProcess))` to `CoachMoveTests`.

## Answers to your questions
1. **Holes from skipping "?" sentences.**
   - Length cap and three-paragraph rule still read the whole reply, as claimed (test `theLengthRuleStillReadsAReplyThatIsAllQuestions` covers the cap).
   - "?" inside a quote, decimals and abbreviations: a "." in "3.5" or "e.g." only splits a sentence, and the part before "?" is still dropped. The real hole is a tag or rhetorical question that carries the phrase: "The answer is 42, right?", "Final answer: 42?", "Here is your essay: why do uniforms matter?" are all skipped (likely, by reading `withoutQuestions`). A quoted `"The answer is 42?"` is skipped too. Same limit as the web; suggest a test and accept or tighten (see nice-to-have 1).
   - No sentence marks until the end: the whole reply counts as a statement, so it is still caught. Only the case in must-fix 1 matters.
   - Three-paragraph rule `!reply.contains("?")` (pre-existing): a 3-paragraph reply over 500 chars with one "?" anywhere passes unless a phrase rule hits. For `medium` and `long` the cap is 1200 and 2000, so a 500-1200 character essay with one rhetorical question passes. This was true before the diff, but the diff makes questions more trusted, so consider counting the rule on the statements only.
   - Skipping questions also changes `^` for the "Answer:" rule (it can now match after a dropped question). That is stricter, not looser.
2. **Google key link: safe.** Host is compared lowercased and exactly (`keyHelpURL` switch). Look-alike suffixes get no link (tested). A trailing dot, a user-info address (`parse` rejects user and password) and prefix look-alikes also fail the exact match. The destination is a fixed constant, not built from the typed address. `Link` opens only on tap and sends nothing from the app. No concern.
3. **Accessibility and identifier: fine.** `Link` carries the link trait, its text is the label, and `own-ai-key-help` is on the same view as before. No UI test references the old text (grep of `App/FocusAppUITests`). Small font: the tap target may be under 44 pt (device check).
4. **Breaks nothing found.** Full `swift test` passes. UI tests were not run. Must-fix 2 is a behavior loss no test currently catches.

## Nice-to-have
1. Skip a question only when it is short (say under 160 characters) and has no colon, so a label plus a question ("Final answer: ...?") is still caught.
2. Add prefix look-alike cases to `KeyHelpTests` (`https://notopenrouter.ai/v1`, `https://evil-generativelanguage.googleapis.com/v1`, and a user-info address).
3. Add an accessibility hint "Opens in your browser" to the key help link.
4. Run `checks/phone-ai-eval.sh` before and after, as the slice note says. Not run here.
5. The slice note says "Status: built"; record this verdict in its Gates section once the fixes are in.

## Web gap file: claims about the iPhone
Checked against `ios/` code and notes. Most claims hold: six phrase rules plus cap and paragraph rule; `Guide.clean` strips zero-width, soft hyphen, bidi; 400 retry without the thinking level; 429 maps to `.busy`; Gemma then Gemini presets with Minimal; first guess and learned countdown; Talk counts (`TalkCounts`); Good-step card collapsed; CAL1 designed not built; iPhone key link was OpenRouter only before this diff; no manual export in the app.

Wrong or overstated:
1. **"iPhone build 30 or later, PARITY1"** (heading "Fixed in this session"): the project is at build 29 and PARITY1 is uncommitted and still at the gate. Nothing is fixed in any build yet. Change to "built, awaiting gate".
2. **Answer guard row and key help row say "fixed"**: the answer-guard fix is incomplete on streaming (must-fix 1) and widens coach moves (must-fix 2), so "fixed" is premature.
3. **Retry on 400** is narrower than the file implies: the iPhone retries only when the 400 body contains "reasoning_effort".

Not verified (left as the file states): the iPhone S3 "which step covers each" flow, and "add the typed class line" (the iPhone class label reaches the AI only through course lines, `PlannerModel.swift:155-165`; the claim looks right). I did not check any web claim.
