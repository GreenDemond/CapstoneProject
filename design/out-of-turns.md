# Out-of-turns lines and "What the service said" (web)

Basis: shared spec `SHARED-spec-gemma-button-and-out-of-turns.md` (parent's call, 2026-11-28). Design judgment, to be tested with a real key. No study is involved.

## What the student sees
One line used to cover 402, 429 and 5xx ("The service is busy or out of credit right now"). It is now split. The same lines show in **Test it again** and the add check, in **Talk**, and in **step suggestions** (Suggest some to start):

| Status | Line |
|---|---|
| 401, 403 | "The service didn't accept the key. Check it in Settings." (unchanged) |
| 400, 404 | "The service didn't accept the address or the model name. Check both in Settings." (unchanged) |
| 402 from OpenRouter (`openrouter.ai`) | "The service is out of credit right now. Try again later." (in the add check and Test it again: the existing "This key is out of credit. Whoever manages the account can add more.") |
| 402 from any other host | "The service couldn't answer. Try again later." (no credit claim) |
| 429 | One line for everyone (hand-off update, 2026-11-29, same as the iPhone): "This AI is busy or out of turns for now. Wait a minute and try again. If it keeps happening, try your other service or come back tomorrow." Google does not say whether a 429 is per minute or per day, so there is no "today" line and no 429 body is needed. |
| 5xx | "The service had a problem. Try again in a moment." |
| anything else | "The service couldn't answer. Try again later." |

Never "you used too many". Never red. No counter, no streak. The app never switches service by itself. The old Google-only line "Gemini says you've used the free quota for now" is gone (it made a claim the app cannot verify).

The coaching moves (Stuck question, Give me an idea, split nudge, setting follow-up, Tidy, weekly) are unchanged: any failure uses their fixed fallback lines, and they do not read the error body.

## "No turns left today": not written yet
The hand-off asks to see a real Google 429 first. This session cannot call the network. So the app now shows, under the plain line, a quiet closed **What the service said** view with the **HTTP status number** and the **error message** from the JSON body (`error.message`; also `[{error:{message}}]`, `{error:"..."}` or `{message}`), plain text only, cut to 300 characters; "(no message)" when the body is not JSON or has no message. It appears for any non-OK status that came back from the service (not for "couldn't reach it" or a timeout, which have no status). Never the headers, the request or the key (the key text is also removed from the message if a service echoes it). Nothing is stored; the view disappears when the line is replaced.

### How the parent triggers a 429 and what to send back
1. Pick one Google helper (Gemma or Gemini) and use it until it answers 429: send many short Talk messages quickly, or press Test it again repeatedly.
2. When the busy line shows, open **What the service said** and send back the **status** and the **message** text. **Never send the key.**
3. Ask the same for a 429 that comes after a whole day's use, if you can reach one: that is the case that would say "no turns left today". Only then will the day wording be written (shared spec: if the body cannot tell per-minute from per-day, only the busy line is used).

## Rules check
Rule 2 (never shame): calm, no blame, no counter. Rule 4: nothing new leaves the device; the view only shows what came back. T8 unchanged. T11: text via `textContent`. Hints-not-answers unaffected. Keys: nothing changes (the key is only used to scrub the message).

## Data
Nothing stored. `askService`, `askChat` and `testService` now also return `status` and `message` on an HTTP failure so tests (and the view) can see them.

## Wording for the parent's okay
The five lines in the table (the 402-other, 429 with and without the other-service sentence, 5xx, and the OpenRouter credit line), the view's summary "What the service said", and its two lines "Status: 429" and "Message: ...".

## Unverified
No real Google 429 was seen. Browser specs `tests/browser/out-of-turns.spec.js` (written, not run) and the edited `chat-search` and `gemini-quick-setup` specs (edited by reading).

## Self-review (AGENTS.md Stage 1)
No rule broken. Not a listed trap. One session size.
