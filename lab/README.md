# Lab: in-browser model test (throwaway, not part of the app)

Answers one question: could a small model running in the browser be a default AI for classmates?
It uses the app's real step prompt and process-step check on the 22 fixtures in `tests/fixtures/assignments.json`.

Not shipped: `scripts/build-site.mjs` only copies the app files, so `lab/` never reaches `site/`.
It loads libraries and models from CDNs on purpose (a test page, so T2 does not apply). Never link it from the app.

Run: `node lab/serve.mjs`, then open http://127.0.0.1:3100/ in Chrome.
Press 1 (check device), 2 (load a model), 3 (run). "Copy results" gives numbers to paste back.
Phones: WebGPU needs an https page, so plain http on the home network will say WebGPU is not available.

Chrome built-in AI is the first engine in the list (desktop Chrome 148+ or Chromebook Plus; 22 GB free disk).
Not covered: MediaPipe (needs a downloaded model file), wllama.
