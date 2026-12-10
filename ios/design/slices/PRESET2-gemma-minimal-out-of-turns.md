# PRESET2 Gemma button, Minimal thinking, out-of-turns line
Status: written, not built. The shared spec for both apps is `/Users/hagan/Documents/ben-project/SHARED-spec-gemma-button-and-out-of-turns.md`; this note is the iPhone half. Read that file first.

## What the student sees and does
1. Start from row: OpenRouter, Gemma, Gemini, Other (Gemma first; parent's call 2026-11-28 after his web tests, see the shared spec's update). Gemma fills name "Gemma", Google's address, model `models/gemma-4-26b-a4b-it`. Typing Google's address also fills in the Gemma model (replaces the GOOGLE2 default `models/gemini-flash-lite-latest`, which stays on the Gemini button).
2. Thinking choice gains "Minimal"; a new Google service starts on Minimal (with Low, Gemma fell back to starter steps on the web). Existing saved services keep their value.
3. Every 429 reply shows one kind line: "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow." Google names `429 RESOURCE_EXHAUSTED` for all limits and does not say the reply tells them apart, so there is no "today" wording. Never switches service by itself.

## Research / decision
Design judgment, to be tested. Evidence: Google's OpenAI-compat page (reasoning_effort mapping), Gemma on the Gemini API page (thinking on/off, "minimal" off), parent's web test of Gemma 26B.

## Stores / sends
Nothing new. Same own-AI path (D6).

## Distracted, stuck, away a week
Out-of-turns is not a failure of the student. The line has no count, no blame, and the work is kept.

## Tests
Logic: presets list has the four ids in order; Gemma address parses; `minimal` encodes as `reasoning_effort: "minimal"`; old saved levels decode; a 429 maps to the one busy-or-out-of-turns line. UI: tap Gemma, see name, address, model.

## Before building
The 429 wording is decided (see item 3); no real 429 body is needed. Gate 1, tests, code, gate 2, full check, commit.
