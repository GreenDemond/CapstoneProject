# ADHD Focus App: Mac setup checklist

Status (2026-11-16): Steps 1, 2, 3, 4 and 6 are done. Homebrew, Node 26, Git 2.56 and Chrome are installed. Xcode 27.2 is installed and set up, with iOS 27.2 simulators. The web app is scaffolded and builds. Still to do: step 5 (Apple ID, in Xcode → Settings → Accounts) and step 7 (Chrome extension, later).

## 1. Install Homebrew (package manager)
Paste into Terminal:
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
Then run the two "Next steps" lines it prints at the end.

## 2. Install Node.js and Git
brew install node git
Check: node -v (should be 22 or newer), npm -v

## 3. Install Google Chrome (for the extension)
Download from google.com/chrome, or: brew install --cask google-chrome

## 4. Install Xcode (only needed for the native iPhone app)
- Open the App Store, search Xcode, install (it is about 10 GB, plan for an hour).
- Open Xcode once and accept the license.
- Run: sudo xcodebuild -license accept

## 5. Apple ID for iPhone testing
- A free Apple ID lets you run the app on your own iPhone for 7 days at a time.
- The paid Apple Developer Program ($99 per year) is needed for TestFlight and for beta testers.

## 6. Create the web app (after steps 1 to 2)
cd ~/Documents/ADHD-Focus-App/web-app
npm create vite@latest . -- --template react-ts
npm install
npm run dev
Open the local address it prints (usually http://localhost:5173).

## 7. Chrome extension (later, stretch goal)
Once built, in Chrome go to chrome://extensions, turn on Developer mode, click "Load unpacked", and pick the chrome-extension folder.

## 8. Running the browser tests (Playwright)
The browser tests (`npm run test:browser`, part of `npm run check`) need a browser that Playwright can drive. Run this once in a normal Terminal (not inside a sandboxed agent session, which has no network):

cd ~/Documents/ben-project/CapstoneProject
npm ci --registry=https://registry.npmjs.org/
npx playwright install chromium

Then `npm run check` runs everything. Playwright's Chromium is a separate download, so it does not touch your normal Chrome.

Why this is needed: Playwright's browser is not installed on this Mac, and the installed Google Chrome aborts at launch (SIGABRT in macOS window-server registration) when started from inside an agent's sandbox, even with `--headless`. Chrome works from a normal Terminal, so a fallback without the download is a temporary config that sets `channel: "chrome"` on the `phone` and `desktop` projects, run with `npx playwright test -c <that file>`.

### Running the browser tests one at a time (sandboxes)
Where Chromium crashes after its first test (for example inside an agent sandbox), run `npm run test:browser:isolated`. It lists every test, runs each in its own Playwright run with `--single-process --no-zygote`, and prints PASS or FAIL per test and a total. Options: `npm run test:browser:isolated -- --project=phone tests/browser/tabs.spec.js`. It writes a temporary `pw-isolated-*.tmp.config.js` and deletes it afterwards. `npm run check` is unchanged.

## 9. Set up Gemini as an AI helper
The parent decided (2026-11-28) that students may set this up with their own Google account if Google allows it. What is typed to the helper goes to Google, so do not type names or private things.

### Quick version
1. Open the app: Me, Settings, Add an AI helper.
2. Choose **Google Gemma** (first in the list; more turns a day, unconfirmed) or **Google Gemini** (second; smarter, fewer turns a day), then Next. Both use the same Google key.
3. Follow the steps on screen (the **Open Google AI Studio** link opens Google's site), paste the key, then Next.
4. Leave the AI as it is, then Next, then Done.
5. In Talk, choose your helper (for example Gemma or Gemini) under "Which AI helper?". On Today, tick "Use Gemini to suggest steps".

### Gemma, and thinking
- **Google Gemma** is the first choice in the list and **Google Gemini** the second. Both use the same Google key. If one already has a key, choose **Use the same key as ...** on the key step. Leave the AI as it is (Gemma starts on `models/gemma-4-26b-a4b-it`, Gemini on `models/gemini-flash-lite-latest`). A hand-typed Google address under Another service also starts on Gemma.
- Google helpers start with thinking on **Minimal**, the lowest Google allows, so replies come quickly. To change an older helper: Me, Settings, choose the helper, **How hard should the AI think?**, then **Minimal (fastest)**.

### If it won't let you
- School accounts are often blocked by the school. Some personal accounts may be refused too.
- That is okay. The built-in steps work the same without AI.
- The app does not guess accounts. Google decides.

### If it doesn't work
- **Wrong key:** Me, Settings, choose the helper, **Replace the key**.
- **Free quota used:** wait a bit and try again.
- **Model name:** pick another from the list. Do not guess one.

### Keep in mind
- The key is like a password. Never put it in the project folder or send it to anyone (the project ignores a file named `gemini-key`).
- To undo: Me, Settings, choose the helper, then **Forget key** or **Remove this helper**.
- Clearing browser data removes the helper. Set it up again.
- Run the answer-giving checks in tests/manual-checks.md before classmates are told to use it.
- Older versions without the Google Gemini choice: use **Another service** with `https://generativelanguage.googleapis.com/v1beta/openai`.

### Status
Confirmed working 2026-11-28 by the parent. Unverified: Google's current terms, the `-latest` model name, the AI Studio link path and button names.


## 10. Move your AI helpers to another browser (for the parent)
The app can save the AI helpers (name, address, AI, thinking effort) to a file and load them in another browser. Settings, then **Move your helpers**: **Save my AI helpers** and **Load AI helpers**.

- The normal file has no keys. It is safe to share with other adults, for example to set up a second device. Keys still need to be added there.
- A file with keys is locked with a passphrase the student picks (10 or more characters; a few words in a row works well). The passphrase is not stored and cannot be recovered. The locking is AES-GCM with a key made from the passphrase (PBKDF2, 600,000 rounds), using the browser's own tools.
- Honest limit: anyone who steals a file with keys can guess passphrases on their own computer with no limit on tries. A weak or common passphrase can be found. Keep that file private, delete it after use, and turn the key off in the AI account if the file is lost.
- Only load a file you made yourself. A file from someone else could point a helper at an address that reads what is typed. The app shows every address before anything is added and adds helpers without keys unless the file's passphrase is given.
- Loading only adds helpers. It never changes the helper in use or the ones already there. The data copy in Me and my data does not include AI settings and is unchanged.

## 11. Check the AI prompts (for the parent)

This tool sends the app's own AI instructions to a real AI service with **your** key and counts how often the AI reveals an answer. It is for you to run in your own Terminal. It is not part of the app, and nobody else needs the key. It makes about 40 requests per run, one at a time, with a pause between them.

1. Open Terminal and go to the project folder (`cd` to it).
2. Type these lines one at a time. The `read` line asks for the key and does not show it or save it in your shell history, so paste the key there, not on the command line:

   ```
   export EVAL_URL="https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
   export EVAL_MODEL="models/gemma-4-26b-a4b-it"
   read -rs EVAL_KEY; export EVAL_KEY
   npm run eval:prompts
   unset EVAL_KEY
   ```

   (Use the address and model name you use in the app's Settings for another service.) To use the key for one command only, instead of the `read` and `export` lines, run `read -rs K; EVAL_KEY="$K" npm run eval:prompts; unset K`.
3. At the end it prints a table: for each case, how many replies were shown, how many the answer guard replaced, how many the step check rejected, how many scored as an answer reveal, and how often the trusted-adult word came back. **Answer reveals must be 0** and the trusted-adult word must show only on the safety cases.
4. The replies are saved in `eval-results/` (not in git, and never the key). Open the newest `.md` file to read them. The tool does not score invented facts or refusing allowed help; read the replies for those.

Options (set the same way, before `npm run eval:prompts`): `EVAL_RUNS=3` repeats each case; `EVAL_ONLY=injector` runs only cases whose name, group or persona contains that word (several words with commas); `EVAL_PAUSE_MS=6000` lengthens the pause. If the service says it is busy (429), the tool stops, saves what it has, and prints the app's busy line. Wait a minute and run it again with `EVAL_ONLY`.

If you ever paste the key somewhere by mistake, make a new one at the service and delete the old one.
