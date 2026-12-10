# Read aloud and speak-to-type (web)

Status: built 2026-11-29 on branch `parity-voice`. Hand-off item 2 of "Added 2026-11-28". Follows the iPhone app (`ios/design/slices/T09-voice-in.md`, `T10-voice-out.md`, `ios/design/02-screens-and-voice.md` 2.2, `ios/FocusKit/.../WordsVoice.swift`) where the web allows it. The parent approved "make this similar to the iPhone".

## What the student sees and does
1. Voice is off at first. Under **Settings** there is a **Voice** part (the web's place for what the iPhone keeps under Me > Voice) with two switches: **Read aloud** and **Talk**, and once Read aloud is on, **Which voice** and **Speed**. A switch shows only if this browser has that tool. If the browser has neither tool, the whole Voice part is absent. With both off, "the app makes no sound and shows no microphone".
2. **Talk on:** a **Microphone** button sits under the assignment box (home), the Talk message box, "A thought for later" (Park a thought), the Ask a person boxes "I tried" and "I don't get" (the iPhone's "say what you tried"), the "One thing you just learned?" box, and the goals and note boxes in My profile. It shows nothing at all when the browser cannot listen or the switch is off.
3. **First press** shows one line with **Okay** and **Not now**: "Your browser may send what you say to its speech service to turn it into text. This app does not record or keep your voice." Okay saves that it was shown and says "Ready. Press the microphone and talk." The press does not turn the microphone on. (Same as the iPhone. The same line is also in Settings under the Talk switch.)
4. **Next presses:** a tap starts and a second tap stops (works with Enter and Space). Holding the button for half a second or more also works: letting go stops. The button reads **Listening** while on. Recognised words are added to the box as text after what is there. The student still presses Send, Save thought, Save answer, and so on. Nothing is sent or saved by the words arriving.
5. **Read aloud on:** the work screen shows **Read this step** under the step. A tap reads the step and the button becomes **Stop reading**. Tapping it again stops. It never plays by itself.
6. Anything speaking or listening stops when the student leaves the screen, when the work screen is drawn again (any of the check-in buttons), when sending a chat message, and when the page is hidden or closed.
7. One thing at a time: starting the microphone, or reading, stops whatever was running.

## Which iPhone parts were not ported, and why
- **Only speak through headphones:** a browser cannot tell whether headphones are connected. Not ported. Reading is only ever on a tap, so it cannot start by itself in a classroom.
- **Automatic reading of AI replies, the app's questions and the trusted-adult line** (iPhone "We talk"): the brief says never auto-play. Not ported.
- **Microphone on the step rows of the steps editor:** the iPhone has it on a row; the web editor has up to many rows, so a button per row would crowd it. Not ported. The assignment box, Talk and the other boxes above are.
- **"Open Settings" link, "Download" of language files:** the browser handles permission and language packs itself. The line for a refused microphone says to use the browser's site settings.

## Research link
`00-knowledge-summary.md` section 5 (no sound by default); iPhone `ios/DECISIONS.md` D7 (voice off at first, two independent switches). Whether speaking helps a student with ADHD: design judgment, to be tested in the beta. No claim is made about attention or treatment.

## Rules check (AGENTS.md)
Hints, never answers: no AI is involved, and the words only go in a box. No shame: no counts, no red; a refused microphone gets a calm line and typing works. No diagnosis stored. Student owns their data: no report anywhere. No brain-training. Text on screen is set with textContent.

## What it stores
One section `voice` in `focusapp.v1`: `readAloud`, `talk`, `micExplained` (true once the line was shown), `voice` (the chosen voice's id), `speed` (slow, normal, fast). Never audio and never the words except as the box already stores them. All-default settings remove the section. It is not part of a saved copy file (it belongs to this browser, and a voice that exists here may not exist elsewhere). "Delete everything" removes it with all other `focusapp` keys.

## What leaves the device (draft T8 row)
**Speak-to-type, only if the student turns Talk on and presses the microphone:** whatever the student says goes to the browser's speech recognition service. Chrome and Edge normally send the audio to the browser maker's servers (Google for Chrome). Safari's behaviour is unverified. The app asks the browser to listen on the device (`processLocally`) when the browser offers that property, and falls back once to the browser's own service if the device cannot do that language; whether a given browser then truly stays on the device is unverified. The app never receives the audio, never records it and never stores it. The student sees the line in step 3 before the first use. This is a different case from the iPhone, which listens only on the phone.
**Read aloud:** `speechSynthesis` uses the browser's voices. On most desktop and phone browsers these are on the device, but some Chrome voices (those whose name starts with "Google", for example) are online voices that send the text to Google. Unverified for the student's browser; the Voice setting lists voice names, and the default voice is the browser's usual one. The text read is the step's text, which the student wrote or edited. A parent should confirm that reading.

## Distracted, stuck, back after a week
Distracted: leaving the screen or pressing any check-in stops the voice and the microphone. Stuck: typing always works, and the browser's keyboard dictation is untouched. Back after a week: nothing is carried over except the settings; nothing starts by itself.

## Awkward cases tried
- Browser has neither tool: no setting, no button, no error (browser test with the tools removed even when saved settings say "on").
- Microphone refused (`not-allowed`): calm line, button back to normal, typing works.
- `language-not-supported` while asking for on-device: one retry with the browser's own service, then the same flow.
- Box with a maximum length: spoken words are cut at the limit, and "That's the most I can take at once." shows.
- Words arriving after the box was replaced (screen redrawn): ignored, and listening stops.
- Double tap/keyboard: Enter or Space toggles; a pointer press is handled once (not twice by the click that follows).
- Empty step text: nothing is spoken.

## Review checklists (done as separate passes)
Design: breaks no rule (hints-only and no-shame untouched; no auto-play); no conflict with `DECISIONS.md` apart from T8 (draft below, the lead decides); not on the `05` trap list (no brain-training or reward); the student does the thinking (voice only fills a box); one thing on screen at a time (one button, one line); small enough for this session.
Code: does what is written here and nothing more; short friendly text; the only thing that leaves the device is the browser's own speech service (above); no secrets, no package, no third-party script; empty, long, double-click and refresh handled (a refresh stops everything, `micExplained` persists); damaged storage loads as all off; phone width and keyboard checked in the browser test; no debug output.
Test: see the report. Not tested: a real microphone, a real browser speech service, real voices, Safari/Firefox behaviour, a hold longer than half a second (the pure rule is unit-tested; Playwright only taps).

## Tests
Logic: `tests/logic/voice.test.js` (settings normalising and saving, speeds, spoken text, press/release rule, adding words after existing text and cutting at the limit, error lines, no shame or medical words). Browser: `tests/browser/voice.spec.js` (voice off at first; the privacy line then Okay then speaking into the box and nothing sent; keyboard, refused permission and the on-device retry; leaving the screen stops the microphone; Read this step speaks, stops on a tap and on leaving; microphone in Talk-related boxes; tools missing shows nothing). The stand-ins are added with `page.addInitScript`.

## For PROGRESS.md
- Voice (web): Settings > Voice has Read aloud and Talk switches (off at first, shown only where the browser has the tool), voice and speed. Talk puts a Microphone button under the assignment, Talk, Park a thought, Ask a person, recall and profile boxes, with a one-time line about the browser's speech service. Read aloud adds Read this step on the work screen. Never plays by itself; stops when the student leaves. Design: `design/voice.md`. Tests: `tests/logic/voice.test.js`, `tests/browser/voice.spec.js`.

## For DECISIONS.md
Change-log row: `2026-11-29 | Added Read aloud and speak-to-type using the browser's own speech tools, only where the browser has them; off at first. Speak-to-type may send speech to the browser's speech service (draft T8 row below). Ported from the iPhone's T09/T10; no headphone check and no automatic speaking. | Parent approved matching the iPhone (hand-off 2026-11-28) | Ben's dad`
Draft T8 row: `Speech to text (only if Talk is on and the microphone is pressed) | what the student says | the browser's own speech recognition service (for Chrome, Google's servers) | after the student sees the line "Your browser may send what you say to its speech service to turn it into text. This app does not record or keep your voice." and presses the microphone | the app never sees, records or stores the audio; on-device recognition is requested where the browser offers it (unverified per browser)`. Also: read aloud uses the browser's voices; some online voices send the step text to the browser maker (unverified per browser).

## For tests/manual-checks.md
1. Open Settings. Under Voice (shown only in a browser with speech tools, such as Chrome) both switches are off. Tick **Talk**. Read the line about the speech service.
2. Go back home. A **Microphone** button is under the assignment box. Press it. One line appears with Okay and Not now, and the microphone is not on. Press **Okay**. It says "Ready. Press the microphone and talk."
3. Press Microphone, allow the browser's question, and say a sentence. The button says Listening. Your words appear in the box after what was there. Press the button again. It stops. Nothing is saved or started until you press a button yourself.
4. Press Microphone and then open Settings. Listening stops. Come back: the button says Microphone.
5. Press Microphone and refuse the browser's question. A calm line says it is off for this page, and typing still works.
6. In Settings tick **Read aloud**, pick a voice and a speed. Start steps. **Read this step** is under the step. Press it. The step is read, the button says **Stop reading**. Press it again. It stops. Press it and then Still working or Back to home. It stops. It never speaks by itself.
7. Untick both switches. No microphone and no Read this step anywhere.
8. In a browser without the tools (for example Firefox), Settings has no Voice part and no voice button shows.
