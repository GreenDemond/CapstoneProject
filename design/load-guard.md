# Load guard and versioned files (2026-12-02)

Basis: the parent's manual reruns of 2026-12-01. The app's script sometimes did not start on the live site (4 of about 12 loads in the rerun): no kind buttons, no tabs, buttons did nothing, and the browser hid the console text. Not a feature; design judgment, to be tested.

## What I found
- The server is fine. From here, all 84 app files came back 200 in about a quarter of a second, three times in a row, with none failing. All 84 files and `index.html` on the live site are byte-for-byte what is on `main` (checked with a hash of each).
- The server sends no cache rule (`Last-Modified` and `ETag` only; Apache 2.4.66, HTTP/1.1). A browser then keeps each file for a while by guessing (about a tenth of the file's age). The app is about 85 small files that load each other. A browser that kept an old copy of one file next to the new copy of another can fail to start, for example when a new file asks for something an old file does not export. The reruns were in a browser that had already loaded the earlier version, and the first failure went away at a new address. That fits, but I could not see the browser's error, so it is not proven.

## What changed
1. **Versioned files in the built copy** (`scripts/build-site.mjs`). In `site/` only, every address our own page and scripts use to load one of our files gets `?v=<build id>`: `index.html`'s script and stylesheet, and every `import` and `from "./x.js"` in our JavaScript. The id is a hash of all the files' names and contents, so it changes whenever any file does. The browser then has to treat a changed file as a new file, and a file that did not change as the same one. The source files are unchanged, so `npm start` and the tests are as before. Third-party files in `js/vendor/` and addresses built from `import.meta.url` (the WebAssembly files) are left alone: they only change when the library is updated.
2. **A load guard** (`js/boot.js`). `index.html` loads a tiny classic script just before the app's module script. It only watches: the app still starts as a normal `<script type="module">`, so the page's `load` event and every test's timing are as before. (A first version started the app with `import("./app.js")`; that let the page's `load` event fire before the app had started and broke four tests that write saved data right after loading, so it was dropped.) The guard shows a calm line when a module file cannot be fetched (the script element's `error` event), when a file loads but cannot run (a window `error` event), or when the app has not marked itself started within 15 seconds. It reloads once by itself ("The app didn't finish loading. Trying once more…"). If it fails again, the line says "The app didn't finish loading. Your saved steps are safe. Try again.", with a **Reload the page** button and a closed **What happened** holding the reason, so a tester can pass it on. It never loops: one automatic retry per visit, remembered in `sessionStorage`, and cleared when the app starts. `js/app.js` sets `data-app-started="yes"` on the page as its last line.

## What the student sees
Nothing, normally. If a file cannot load: the line above. Saved steps and answers are never touched by this.

## What it stores
Only a `sessionStorage` note (`focusapp-boot-retry`) for the one automatic retry. Nothing leaves the device.

## Still on the parent's server
`index.html` itself has no version in its name, so a browser that kept an old copy of it can still ask for the old set of files. For that, ask the server to check each time (`Cache-Control: no-cache` for html, js and css; see `design/deploy.md`). With versioned files this is no longer needed to avoid a mix, but it is still the right setting.

## Tests
`tests/logic/build-site.test.js` (the id, the rewrite, one id everywhere, nothing third-party or built from `import.meta.url` touched), and `tests/browser/built-site.spec.js`, which serves the built copy the way a plain Apache does and checks that the app starts, that every file of ours is asked for with the same id, that a file that cannot load gives the calm line, one automatic retry, then the Reload button and the details without looping, and that a failure that clears on the retry starts the app.

## Review
Rules: nothing here asks, stores or sends anything about the student; no AI; no shame wording. DECISIONS: T1 (no build step in the shipped app) holds, because the built copy is made by a script that is not part of the shipped app, as `npm run build:site` already was. T2: no third-party code added. One thing on screen: a short line only when something went wrong.
