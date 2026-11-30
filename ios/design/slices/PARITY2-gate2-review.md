# PARITY2 Gate 2 code review: COURSE1 and HEUR1

Reviewer: read-only pass of the uncommitted `ios/` diff plus the new files (Logic/CourseSteps.swift, Logic/Heuristics.swift, CourseReuseTests, HeuristicsTests, HeuristicsFixtures, HeuristicsUITests). Ran `cd ios/FocusKit && swift test`: 768 tests in 48 suites passed. Did not run the simulator, `check.sh` or the UI tests, so everything about screen layout, VoiceOver and the UI tests is read, not observed. Reproduced one trap with a 3-line standalone Swift program (see must-fix 2).

**Verdict: FIX FIRST.** Two real defects (a reset that never happens, and an integer overflow crash) and stale design notes. Most gate 1 items are done well. Fixes are small.

## Gate 1 must-fix items, checked in code

COURSE1

| # | Item | Result |
|---|---|---|
| 1 | Closure from the record, not `recordLines` | Done (confirmed). `PlannerModel.courseSteps`, set in `AppModel.swift:120` to `CourseSteps.latest(forClass:in: learner)`, which reads `record.entries` directly, trims and lowercases both labels, takes the newest by date. |
| 2 | `useLastTimeSteps`, `Draft.reusedFromClass`, lenient decode | Done (confirmed). Decoded with `try? ... ?? nil` (Draft.swift:95). Cleared in `makeSuggested`, `importSteps`, `beginSaying`. Test covers relaunch, old file, and a wrong-typed value. |
| 3 | Goes through the replace question | Done in code (AssignmentView: `Replacing.lastTime`, `wouldReplaceSteps`, confirm path calls `useLastTimeSteps`). No test, unit or UI, exercises it (possible gap, see nice-to-have). |
| 4 | Honest parse | Mostly done. Prefix is removed at the first ": " (not by known label; fine because kind labels hold no colon), split on " / ", last piece dropped when the line is at 300 units. The 300-unit test builds its line with `Text.cut`, not through `writeCourseLine`, but the length rule is the same. A step with " / " is tested and reads as two, as designed. |
| 5 | Guards and edge cases | Done. Stage guard lives in `lastTimeSteps` (`stage == .assignment`), so a second tap returns false (tested). Deleted line, trailing space and case tested. |
| 6 | Needs text? | Code: no text needed. The note does not say so (see must-fix 3). |
| 7 | Template sections | **Not done.** See must-fix 3. |

HEUR1

| # | Item | Result |
|---|---|---|
| 1 | Cache, cap, timing test | Done. `heuristicCache` is `@ObservationIgnored`, keyed by the cleaned text; input capped at 20,000 UTF-16 units; pathological timing test (3 s total budget) and 100,000-char no-crash test exist. Timing inputs lack the "6,000 spaces after a period or digit" shapes gate 1 named, and the budget is loose. |
| 2 | ASCII digits, boundaries, fixtures | Mostly done. `[0-9]` everywhere, ICU simple `\b` (apostrophe test passes), non-ASCII digit, 20-digit range, CRLF, NBSP cases exist. **Int range arithmetic overflows (must-fix 2).** NBSP and the 20-digit case are no-crash checks only, and there is no fullwidth-digit case. |
| 3 | Looks like rule | Done in the model, **broken across assignments (must-fix 1)**. Uses `kindPicked`, `kindId == "other"`, not-"other" suggestion, stage guard; "Use this" calls `setKind`. |
| 4 | Cleaned text, UTF-8 substring test | Cleaned text: done (`PastedText.clean(draft.text)`). The byte test runs only on the 22 fixture texts (no emoji, accents, CRLF, NBSP), and on raw text rather than cleaned text. |
| 5 | No-list guard, defaulted parameter | Done. `chunkCount: Int? = nil`; chunks only when `listItems` is empty; `SharedCasesTests` call is unchanged and green. `giveIdea` passes no count, so ideas never get chunks (safe). |
| 6 | Card below steps, collapsed | Done. The card sits after add-step and get-ready, before the AI check section, `linesOpen` starts false. Gate 1 also asked to hide it when the AI check's lines show; not done, and not recorded as a decision. |
| 7 | Paths | The code is in the right place. The note still has the wrong paths, `Regex` and `suggestedKind` names (must-fix 3). Never-shame test already scans `WordsAI.swift`, so the new words are covered. |

## Must-fix

1. **`kindPicked` is not cleared when Start empties the draft (confirmed).** `PlannerModel.start()` does `draft = .empty` (PlannerModel.swift:659) but only `reset()` sets `kindPicked = false`. A student who taps a kind chip for one assignment, starts it, then pastes the next assignment will never see "Looks like" again until the app is relaunched or data is deleted. Clear it where the draft is emptied (in `start()`), and add a test: pick a kind, `start()`, paste a new essay prompt, expect `lookedLikeKindId == "essay"`.
2. **`chunkQuestionSteps` traps on huge but valid `Int` values (confirmed).** `let total = only.end - only.start + 1` runs before the `start < 1` and range checks. Text such as `questions 0-9223372036854775807` makes `Int.max - 0 + 1` overflow, and Swift traps (reproduced). A second route: a start near `Int.max` with a small span overflows in `from + size - 1` or `from += size`. This runs when the student taps Suggest some with no AI; the draft is saved with the text, so each tap would crash again. The 20-digit test only covers `Int()` returning nil. Fix: reject any number above a small bound (for example more than 6 digits, or `> 100_000`) right after parsing, before any arithmetic. Add tests for `0-9223372036854775807` and `9223372036854775802-9223372036854775807`.
3. **The two design notes were not updated after gate 1.** `HEUR1-no-ai-heuristics.md` and `COURSE1-reuse-class-steps.md` are still the pre-review text and say "designed". HEUR1 still names Swift `Regex`, `FocusKitTests/Fixtures/assignments.json`, `FocusKit/Logic/Heuristics.swift` and `PlannerModel.suggestedKind`; the code uses NSRegularExpression (ICU), Swift-literal fixtures and `lookedLikeKindId`. COURSE1 still says `recordLines(course)` and `importSteps`. Neither has Gates, Unverified, "Differs from the web app", or what `Draft.reusedFromClass` stores. AGENTS needs the note to match what shipped. Write these, record that the button needs no assignment text (and so a reused-steps assignment has no text for Check my steps), that the kind memory flag resets on relaunch, that the AI path ignores chunks, and the verdict lines "Gate 1 FIX FIRST, items applied" and this review's.

## Answers to the specific risks

**Can a requirement line or chunk step hold text not from the paste?** Requirement lines: no, by construction. Every line is a slice (`components(separatedBy: .newlines)`, `substring(with:)` of a regex group, `substring` between sentence ends, then `trimmed`). Nothing is rebuilt from captures. Sentence split points are the ASCII `.`, `!`, `?` (one UTF-16 unit each), so a surrogate pair cannot be split and the `+ 1` range arithmetic is correct. A skipped over-200 line is dropped, not cut. The only lossy step is the 20,000 cap, which is a prefix. Chunk steps are not slices by design: "Do", the matched word lowercased, "s", numbers, "to". One oddity: ICU case-insensitive matching uses case folding, so a long-s `ſ` or similar could match a keyword, and the code only appends/removes an ASCII "s" on the lowercased original, giving something like "Do problemſs 1 to 2". Contrived; map the word to a fixed ASCII table (nice-to-have).

**ICU vs JS.** `\b` in NSRegularExpression defaults to simple word boundaries, so the apostrophe case behaves (tested). Differences all fail closed: ICU `\w` includes accented letters, so "essayé" or "musté" no longer match where JS would; Cyrillic and CJK text match no keyword, so no suggestion and no lines (Cyrillic or CJK with ASCII numbers and a unit word still can). `\s` includes NBSP in both. Digits are `[0-9]`. `[0-9]` with case-insensitive is unaffected. The group-not-matched case (`NSNotFound`) is guarded where a group is optional, and groups 1 to 3 in the range pattern are mandatory.

**Crash paths.** Force-try is only on three fixed patterns (valid, run by the tests); two of them lack the `swiftlint:disable` comment the first has, so lint may complain (check). `Int(...)` is nil-safe. UTF-16 math always goes through `NSString`, `before` may start inside a surrogate pair, which yields a replacement character in a throwaway string, not a crash. The only trap found is must-fix 2.

**@Observable mutation during view update.** None. The cache is `@ObservationIgnored`, written inside a computed read, so no observed property changes during `body`. `kindPicked` is only written from actions. Cost per render is a clean (6,000 chars) plus a string compare, three times on the assignment screen; acceptable.

**Small screens and accessibility.** The card is below the steps and collapsed, so it should not affect the first-steps margin SMALL1 measured; I did not measure it. The Looks like row and the class button add roughly 40 to 50 pt to the assignment screen, which scrolls. The toggle has an identifier and `accessibilityValue` expanded/collapsed. Gaps: the chevron is not `accessibilityHidden` (the tips card hides it), so VoiceOver may read "up/down arrow" after the title; "Use this" has no label saying what it picks (add "Use Essay"). The new toggle uses `LinkButtonStyle`, the tips card uses `.plain` with a `contentShape`; check the tap area.

**What I did counting.** `useLastTimeSteps` sets `suggested = true`, `fromAI = false`; `start()` passes `draft.suggested` to `SavedWork`. Only the draft flag is tested, not the saved value after Start (existing path, low risk).

**Shame or attention claims; stored data.** Wording is fine: "Looks like: Essay.", "Copied from what you pasted. Does each one have a step?", "Steps from last time. They may be a little different. Change anything." No attention or treatment claim. Stored: only `Draft.reusedFromClass` (a copy of the class label the student typed, already in the draft) in the draft file. Suggestions and requirement lines are not stored (tested). The label is not cut to a length on load; it is only tested for presence, so harmless.

## Nice-to-have
- Hide the requirements card when the AI check's lines are showing, or record that both may show.
- A UI test for the class button and the replace question; a unit test that `start()` stores `suggested == true` for reused steps.
- Add byte-level substring checks for emoji, accents, CRLF and NBSP texts, run on the cleaned text; add fullwidth digits and long space-run timing inputs.
- Button text shows the raw typed class including a trailing space; show it trimmed.
- Chunk word from a fixed ASCII table instead of the lowercased match. Two mentions of the same range with different "odd" context keep only the last one's flag.
- `swiftlint:disable` on the two other `try!` lines.
- Measure the editor on iPhone 11 and SE at the largest text size once the simulator may be used.

## TALK1 and KEY1: still un-built, and what the parent decides

Confirmed. `git status` for `ios/` shows no changes to chat, Talk, `SavedWork`, `Settings`, `OwnAIModel` or the Keychain files; `DECISIONS.md` is unchanged; only their notes exist (untracked). The notes themselves have no Gates sections yet.

**KEY1** is blocked on D6/D8. Parent decision to record in the change log, replacing the D8 closing sentence ("one service's key is never sent to another service's address") and the D6 "its own key" line: *"A key may be copied to another service only when the scheme, host and port are the same. It is never sent to a different host. A key the student changes later has to be copied again."* Parent answers yes or no; "no" means KEY1 is dropped.

**TALK1** needs two parent decisions before code:
1. Default: the switch "Let the AI see my assignment in Talk" is **off** at first (recommended; matches PROG2 and HOW1), with a one-tap offer in Talk. The parent confirms off, or chooses on for Apple's on-device AI only (two behaviours to test).
2. The D8 row, exact text from gate 1: *"The student has written or pasted an assignment and started its steps, has turned on "Let the AI see my assignment in Talk" in Me (off at first), has chosen their own AI service, and chats on Talk (TALK1) | In addition to what the chat row already sends: the assignment text the student pasted (cleaned, cut to 1,500 characters) and the class label if they typed one, each in one quoted line marked as information only, with every message of that chat until the student taps Clear for that chat. Not sent: with Stuck question, Tidy it, the split-step question, Check my steps, the block-length follow-up or the weekly look-back; in a chat opened from My chats; after the assignment is finished. The assignment text is kept on this iPhone with the saved steps until the work is finished or Delete everything, and is in the student's backup when the backup switch is on. With Apple's on-device model nothing leaves. Parent to confirm before classmates."* Also, TALK1 is "built, not cleared" until the persona run on a real phone (gate 4).

Not verified: UI tests, simulator layout, VoiceOver, `check.sh`, lint.
