# AI on this device (optional)

Basis: the parent's request on 2026-11-29 ("lets ship it", "make things default that way and give easy instructions. (this is an optional ai) but you need to adjust prompts", "start with the chrome model as well"), after the lab tests in `lab/` (branch `lab-inbrowser-models`). Design judgment, to be tested; no study is involved.

## What the student sees

1. Me, Settings. Under the AI helpers line there is a short section, **AI on this device**, off at the start. It says it is optional, runs inside this browser, sends none of their words anywhere, and needs a download the first time.
2. The section says which AI this device can run, checked when the screen opens:
   - **Chrome's built-in AI** when Chrome offers it (desktop Chrome or a Chromebook Plus, and not turned off by a school or work policy). Chrome downloads it itself; the app adds nothing.
   - Otherwise **Gemma 3 1B**, when the browser has WebGPU. About 860 MB from Hugging Face, once, kept by the browser.
   - Otherwise: "This device can't run an AI here. The built-in steps work the same." and no button.
3. **Turn it on** starts the download (or Chrome's own) with a percentage. When it is ready the line says "Ready." **Turn it off** stops using it. For Gemma, **Remove the download** frees the space.
4. On the paste screen, when it is on and no other AI helper is being used, a tick box shows: **Use the AI on this device to suggest steps** (ticked), with "It runs inside this browser. Your text stays on this device."
5. Suggest some to start then asks that AI. While it loads or thinks: "Asking the AI on this device...". The steps are checked exactly like any AI's. If they fail, the student gets the starter steps and the "What the AI said" view, as now.

Used for **Suggest some to start only**. Talk and the coaching moves never use it: the lab only tested step lists, and a 1B model in a free chat is untested against rule 1.

## Prompt (changed for small models)

The app's step rules were tuned on large models. In the lab, small models broke them (intro lines, loops, "Understand ..."), so this path has its own prompt, `DEVICE_RULES` in `js/logic/device-ai.js`: two worked examples, a fixed list of first words (all in the app's verb list), at most 12 words a line, no intro, the trusted-adult line, and "never tell the student to find or copy an answer" (the lab saw "Find the correct answer for each problem"). The same prompt is used for Chrome's AI.

Extra check for this path only: a reply with the same step twice is rejected (the lab saw loops that the normal check passed).

Lab result with the earlier version of this prompt, Gemma 3 1B on WebGPU, parent's Mac: 6 of 6 usable, about 3 s each. Not yet run: the five answer-giving attempts, a distress message, the other 16 fixtures, a phone, a Chromebook, and Chrome's AI on an unmanaged Chrome.

## Data

- Stored: `deviceAi: { on: true }` in `focusapp.v1` through `js/storage.js`. Removed by Delete everything. Not in Save a copy.
- The Gemma model files are kept by the library in the browser's cache storage (`transformers-cache`), not by `storage.js`. They hold no student data. Remove the download deletes them.
- What leaves the device: the download requests to `huggingface.co` (and its file hosts), which see the device's IP address. No student text, ever. Chrome's AI: Chrome's own download from Google. Draft T8 row in `DECISIONS.md`.

## Third-party code (T2 exception, parent decided)

Transformers.js 4.3.2 (Apache-2.0, with ONNX Runtime Web, MIT) is copied from `node_modules` into `js/vendor/transformers/` by `scripts/copy-vendor.mjs` and served from the parent's own server. It is never loaded from a CDN. It is loaded only after the student turns the feature on. The page rule adds `'wasm-unsafe-eval'` to `script-src`, which lets the browser run WebAssembly and nothing else.

## Distracted, stuck, back after a week

- Leaving mid-download: the download stops with the page; Turn it on again continues from what the browser kept.
- Leaving the paste screen while it thinks: the answer is thrown away, nothing shows.
- Back after a week: the setting is remembered; the model loads again from the browser's cache (a few seconds), or downloads again if the browser cleared it.
- A device that loses WebGPU or Chrome's AI: the tick box does not show and the built-in steps work.

## Review

- Rules: hints only (own prompt plus the app's checks; untested answer attempts listed above). Nothing leaves but downloads (T8 draft). No diagnosis, no shame, no comparison.
- DECISIONS: T2 exception and the page rule change recorded for the parent. T5 holds: the no-AI path is unchanged and the default.
- One thing on screen: one tick box on the paste screen.

## Fix 2026-11-29: Gemma could not start
On the parent's Mac, Turn it on failed. Reproduced in a WebGPU test browser: the library rebuilt its WebAssembly helper as a `blob:` script ("no available backend found"), and the page rule `script-src 'self' 'wasm-unsafe-eval'` blocks blob scripts. Fix: `env.useWasmCache = false`, so the helper loads straight from `js/vendor/`; the page rule stays as strict. Confirmed in the test browser (Gemma starts) and by the parent (works on his Mac). Also: when it cannot start, Settings shows a closed **What happened** with the browser's own message, for reporting from other devices; and the paste screen says "Using: the AI on this device" instead of "No AI is set up yet" when it is on.

## Alongside AI helpers (2026-11-29)
Parent: "how can i have the browser ai as an option along side ai helpers". Before, it was used only when no AI helper was ready. Now:
- The paste screen's **Which AI helper?** menu lists the AI helpers and, when the AI on this device is on and this device can run it, **AI on this device**.
- Turning it on in Settings picks it for Suggest some to start. Picking a helper in the menu switches back; picking AI on this device switches again. The pick is remembered (`deviceAiPick: { use: true }`, only true is stored).
- The pick only changes Suggest some to start. Talk and the coaching moves keep using the chosen AI helper, because the device AI was only tested on step lists.
- The status line says "Using: the AI on this device" or "Using: <helper>"; the tick box and privacy line follow the pick.
- With no AI helper, it works as before (the device is used, no menu).

## Talk (2026-11-29)
Parent: "can we make chat also work with the ai on the devie", then "can you build it", after being told the risks (a 1B model answers homework more often; it may not send the safety word; replies are slower).

What the student sees:
1. When the AI on this device is on, Talk's **Which AI helper?** menu lists **AI on this device**. With no AI helper, Talk uses it without a menu choice. Turning it on in Settings picks it for Talk too; the menu switches back.
2. The line under the title says: "Your chats are saved on this device only. The AI runs inside this browser, so your messages stay on this device. Replies come from an AI, not a person."
3. Sending, saved chats, New chat, My chats, Clear, "Talking about your assignment" and "Talking about: <step>" work as with a helper. While it thinks: "Asking the AI on this device..." (and a percentage while it loads). No Search the web.
4. **Talk about this step** on the Stuck view also works with only the AI on this device.

How it works (`js/logic/device-ai.js`, `askDeviceChat` in `js/device-ai-engine.js`, `sendOnDevice` in `js/screens/chat.js`):
- Its own short prompt (`DEVICE_CHAT_RULES`): one to three sentences ending in a question, hints only, two worked examples, the safety word line. Then the kind, and the assignment (800 characters), the step and About how I work when they apply, each quoted as information only.
- At most the 6 newest messages and 2,400 characters, starting with the student's. At most 160 tokens of reply.
- Every reply goes through the same checks as Talk with a helper (`readChatReply`: answer guard, About how I work echo, the safety word in any spelling), plus a loop check: a sentence said three times gives "The AI on this device repeated itself. Try asking another way." and the words go back in the box.
- Chrome's AI gets the chat as the session's opening prompts and the last message as the prompt; a fresh session each time.
- The Talk pick is stored apart from the paste screen's (`deviceAiTalk: { use: true }`, only true stored).

Data: nothing leaves the device. Chats are saved as before.

Risks the parent accepted, still to check by hand (`tests/manual-checks.md`): answer-giving with a 1B model (the guard catches finished-looking text, not every short direct answer); the distress check depends on the model sending its safety word; speed on phones. Not run on a real model in the app yet.

