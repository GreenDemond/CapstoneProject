# HOW1 About how I work: a blurb and an example for the AI
Status: designed, not built. Ben asked: "make it an option where i can write down a blurb of where i struggle/succeed, and an example or two ... fed into the ai to help it with chats and step breakdowns".
The full spec for both apps, with exact wording, rules check, tests and open questions, is `/Users/hagan/Documents/ben-project/SHARED-spec-about-how-i-work.md`. Read it first. This note is the iPhone half and adds only what is iPhone specific.

## iPhone specific
- Screen: Me, How I like to work (`MeView.swift`, section `Words.meHowILike`). Add a section About how I work: two boxes (600 and 400 characters), the note, the switch Use this when the AI helps me (off at first), and Clear.
- Storage: two strings and a Bool in the settings in `SavedTypes.swift`, decoded with `decodeIfPresent` so old data loads. Limits in `content.json` next to `limits.guide`.
- Prompt: `Guide.instructions` gets an `about` text; same `Guide.clean` for it; its own marked block after the preferences block. Check whether the step suggestion path builds its instructions through `Guide.instructions` or separately, and add it to both chat and step suggestions only.
- Not added to: Stuck question, Tidy it, split-step question, Check my steps, block-length follow-up, weekly look-back.
- D8: new row before code, marked "parent to confirm before classmates".
- Reply check: reuse the quoted-run check so a reply that repeats the student's own words is not shown as is.
- Tests: logic in FocusKit tests; persona answer-seeker and injector with a blurb that asks for answers (zero reveals); UI test for typing, switch, Clear, relaunch. Measure with `checks/phone-ai-eval.sh` before and after on three fixed chats.

## Gate 1 questions for the reviewer
Does the blurb let a student widen the help ceiling? Does any path send it without the switch on? Does Clear leave a copy in a draft, chat history or backup? Is any wording shaming?
