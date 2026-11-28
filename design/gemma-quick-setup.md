# Google Gemma quick setup, and minimal thinking for Google helpers

Basis: design judgment, to be tested. No study is involved. It removes typing a long address and the model name, and keeps the AI's thinking short so replies come quickly (a student waiting on a slow reply is more likely to drift).

Parent's request, 2026-11-29: "an option for gemma as well as gemini-flash-lite" (name Gemma, the Google address, model `models/gemma-4-26b-a4b-it`, a key, thinking Low, "It works") and "we need thinking to be minimal for gemini (either model)".

## What the student sees

1. Settings, **Add an AI helper**. Four choices: OpenRouter, Google Gemini, **Google Gemma**, Another service. The new choice's hint: "Google's open AI model. Same Google key."
2. Choosing it hides the address box. Next goes to the key step. No address is typed.
3. Key step:
   - With no saved helper at the Google address: the same three get-a-key steps, link, "Buttons may be named differently.", the "If Google says no" line and the privacy line as for Gemini. No new claims.
   - With a saved Google helper that has a key: a button **Use the same key as <name>** (the existing reuse button; Gemini and Gemma use one Google key). The get-a-key steps are left out then; the "If Google says no" and privacy lines stay.
4. Pick step: the pull-down starts on `models/gemma-4-26b-a4b-it`; the name box starts as "Gemma". The list comes from Google, so it may also hold `models/gemma-4-31b-it`, the other hosted Gemma. Nothing else is named by the app. Next, check, Done.
5. A Gemini and a Gemma helper can both exist: different names and models, one address. The existing rules refuse only the same address with the same AI, and a name already taken.
6. Going Back and choosing the other Google option swaps the automatic name and the pick (Gemini's AI never carries into Gemma). A name the student typed is kept.

A hand-typed Google address, and the Gemini quick setup, still start on `models/gemini-flash-lite-latest`.

## Thinking

- Google's address gets only one field, `reasoning_effort`. Other hosts are unchanged (OpenRouter: `reasoning`; others: the several fields).
- New menu choice **Minimal**, the lowest setting. For a Google helper the pull-down reads: None (same as Minimal), Minimal (fastest), Low, Medium, High (slowest). Other helpers keep None, Low, Medium, High (a Minimal choice shows there only if a helper already holds it).
- New Google helpers (both quick setups and a hand-typed Google address) start on Minimal; all other new helpers still start on Low. Saved helpers keep their saved value; nothing is migrated. A missing or damaged saved value falls back to Minimal at Google and Low elsewhere.
- None on a Google helper is sent as `minimal`, because Gemini 3 and 4 refuse `none`.
- The existing retry stays: if Google answers 400 to the field, the request is repeated without it and the quiet line says so. (Without the field the model's own default applies, possibly high. This is why only the documented field is sent.)
- No `extra_body` thinking config is sent (`reasoning_effort` and `thinking_level` cannot be used together).

## Research (read 2026-11-29; paraphrased)

| Claim | Source | Status |
|---|---|---|
| `reasoning_effort` maps per model. `minimal` is thinking level `low` on Gemini 4, `minimal` on Gemini 3.1 Flash-Lite and Gemini 3 Flash, and a budget of 1,024 on Gemini 2.5. `low` maps to low/low/low/1,024. `xhigh` exists on two Gemini 4 models only | Google OpenAI compatibility, "Thinking": https://aistudio.google.com/docs/openai | Documented by Google |
| With no `reasoning_effort` Gemini uses the model's default | same page | Documented |
| `none` disables thinking only for 2.5 models. Thinking cannot be turned off for Gemini 2.5 Pro, 3 or 4 | same page | Documented |
| `reasoning_effort` and `thinking_level`/`thinking_budget` (in `extra_body.google.thinking_config`) overlap and cannot be used together | same page | Documented |
| `models/gemini-flash-lite-latest` resolves to the current Flash-Lite, so `minimal` is the right lowest value | same page | Documented |
| Google hosts the two largest Gemma 4 models, `gemma-4-31b-it` and `gemma-4-26b-a4b-it`; the smaller ones are not hosted. Same API key as Gemini | Google's Gemma docs, https://gemma.ai/deployment/gemini-api/ (reached by redirect from ai.google.dev) | Documented |
| Gemma 4 thinking is an on/off toggle: level "high" turns it on, "minimal" turns it off | same page (native generateContent API) | Documented for the native API only |
| Gemma 4 supports the system role natively, so the app's instructions are fine | Gemma 4 model card, https://ai.google.dev/gemma/docs/core/model_card_4 | Documented |
| Free tier: Gemma 4 and the Flash-Lite models are in it; Google may use free-tier prompts and replies to improve its products and human reviewers may see them; the paid tier is not used that way; EEA, UK and Swiss users get paid-tier terms | Third-party summaries dated Oct 2026 (apidog.com, dev.to) | **Unverified** against Google's terms page |
| Whether a billing-enabled project gets the paid-data protection for Gemma | An unanswered Google forum thread | **Unknown** |

## Unverified

- Whether the OpenAI-compatible endpoint passes `reasoning_effort` to Gemma. The compatibility page's table lists Gemini models only. The parent saw Gemma work with effort Low, so the field is at least not refused. If Gemma ignores it, replies may be slower than Minimal implies; the parent should say so (manual check added).
- Google's current data terms for Gemma and for the free tier.
- No real Gemma or Gemini call was made in building this; every test uses a stand-in.

## Update 2026-11-28 (parent's call, from the shared spec): Gemma first

- **Order and defaults.** In Add an AI helper, **Google Gemma** is now listed before **Google Gemini**. Gemma (`models/gemma-4-26b-a4b-it`) is the model filled in for the Gemma quick setup **and for a hand-typed Google address**; Gemini (`models/gemini-flash-lite-latest`) is filled in only by the **Google Gemini** quick setup (smarter, fewer turns a day, per the parent). Both stay editable. In code: `GOOGLE_DEFAULT_MODEL` is Gemma, `GOOGLE_GEMINI_MODEL` is Gemini (`js/logic/ai-services.js`); `defaultModel` returns Gemini only when the provider is `google`.
- **Minimal on a hand-typed address.** Already so: `defaultEffortFor` keys on the Google host, not on the quick setup (tested: a helper added by `addService` with only the address gets `minimal`).
- **The note under the thinking menu** now depends on the model (`googleEffortHint`): a model id starting `gemini` (with or without `models/`) says "Gemini can't fully switch thinking off. Minimal is the lowest, and None is sent as Minimal."; a `gemma` model says "Minimal asks Gemma to keep thinking off. None is sent as Minimal."; any other model says "Minimal is the lowest setting Google offers, and None is sent as Minimal." Google's Gemma page says Minimal turns Gemma's thinking off, but that is documented for the native API only. **Unverified: whether the OpenAI-compatible endpoint handles `reasoning_effort` the same way for Gemma.** That is why the Gemma line says "asks".
- Wording for the parent's okay: the two new hint lines above. The "Gemini says you've used the free quota" line is replaced under the out-of-turns work (`design/out-of-turns.md`).

- **Parent's report (2026-11-28):** Gemma on Minimal works (model `models/gemma-4-26b-a4b-it` with the `models/` prefix, Google OpenAI-style address). No fallback count given yet. Defaults unchanged.

## Wording for the parent's okay

- Choice name: "Google Gemma". Hint: "Google's open AI model. Same Google key."
- Automatic helper name: "Gemma".
- Thinking menu for Google helpers: "None (same as Minimal)", "Minimal (fastest)", "Low", "Medium", "High (slowest)".
- Hint under it for Google helpers: replaced on 2026-11-28, see "Update 2026-11-28" above (Gemini model: "can't fully switch thinking off"; Gemma model: "Minimal asks Gemma to keep thinking off.").
- Reused: all Gemini key-step wording, "Use the same key as <name>", the 429 line (replaced 2026-11-28, see design/out-of-turns.md; it used to read "Gemini says you've used the free quota for now. Wait a bit and try again." and (this then says Gemini for a Gemma helper; left alone to avoid a new claim, tell me if you want "Google says").

## Data

Nothing new is stored. A Gemma helper has the same fields as one added by hand (address, model, name, effort `minimal`, key hint, key in the key store). "Minimal" is a new allowed value of the existing `effort` field, also accepted by Save and load AI helpers. What leaves the device is the same as for Gemini (DECISIONS T8, Google row).

## Awkward cases

- Cancel at any step saves nothing. A wrong key gives "That key didn't work."
- A helper already named Gemma, or the same Gemma model at the Google address: refused with the existing lines.
- Older helpers file without Minimal loads as before; a file with an unknown effort becomes Minimal for a Google helper and Low otherwise.
- Keyboard only: radio, buttons and menu are all reachable (tested).

## Self-review (AGENTS.md Stage 1)

- Breaks no rule: no shame wording, no diagnosis, key stays on the device, privacy line shown. Hints-only rules are unchanged and apply to Gemma like any helper: **run the answer-giving checks for Gemma before classmates use it** (manual checks).
- No conflict with DECISIONS (T2: the link only; T8: same endpoint and data as Gemini). Not a listed trap.
- Small enough for one session.
