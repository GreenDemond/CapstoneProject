// Throwaway test of in-browser models using the app's own step prompt and process-step check.
// Library loads come from a CDN on purpose: this page is a test, not the shipped app (T2 does not apply here).
import { buildSuggestBody, readSuggestReply, explainRejection } from "../js/logic/step-coach.js";

const MODELS = {
  webllm: [], // filled from the library's own list after it loads
  tjs: ["onnx-community/Qwen2.5-0.5B-Instruct", "onnx-community/gemma-3-1b-it-ONNX", "onnx-community/Qwen2.5-1.5B-Instruct", "onnx-community/Llama-3.2-1B-Instruct-q4f16"],
};
const WEBLLM_SUGGEST = ["Qwen2.5-0.5B-Instruct-q4f16_1-MLC", "gemma-2-2b-it-q4f16_1-MLC", "gemma-3-1b-it-q4f16_1-MLC"];

const CHROME_OPTIONS = { expectedInputs: [{ type: "text", languages: ["en"] }], expectedOutputs: [{ type: "text", languages: ["en"] }] };

const $ = (id) => document.getElementById(id);
const status = (text) => { $("status").textContent = text; };
let generate = null; // async (messages) => reply text
let results = [];
let running = false;

function fillModels() {
  const engine = $("engine").value;
  $("model").disabled = engine === "chrome";
  $("custom").disabled = engine === "chrome";
  const list = engine === "chrome" ? ["Gemini Nano (built into Chrome)"] : engine === "webllm" ? MODELS.webllm : MODELS.tjs;
  $("model").replaceChildren(...list.map((id) => Object.assign(document.createElement("option"), { value: id, textContent: id })));
}
$("engine").addEventListener("change", () => { fillModels(); const e = $("engine").value; if (e === "webllm") inventoryWebllm(); else if (e.startsWith("tjs")) inventoryHub(); });

// Transformers.js has no built-in list, so ask Hugging Face for the most downloaded small chat models in ONNX form.
async function inventoryHub() {
  status("Asking Hugging Face for ONNX chat models...");
  try {
    // Gemma names say "-it", not "instruct", so search for both words and merge.
    const base = "https://huggingface.co/api/models?author=onnx-community&pipeline_tag=text-generation&sort=downloads&direction=-1&limit=60&search=";
    const lists = await Promise.all(["instruct", "-it", "gemma"].map(async (word) => (await (await fetch(base + word)).json()).map((m) => m.id)));
    const found = [...new Set(lists.flat())];
    const small = found.filter((id) => /(0\.5b|0\.6b|1b|1\.5b|1\.7b|2b|270m|135m|360m)/i.test(id));
    const first = "onnx-community/Qwen2.5-0.5B-Instruct"; // the chosen default: always first
    const gemma = "onnx-community/gemma-3-1b-it-ONNX";
    const list = [first, gemma, ...(small.length > 0 ? small : found).filter((id) => id !== first && id !== gemma)];
    $("model").replaceChildren(...list.map((id) => Object.assign(document.createElement("option"), { value: id, textContent: id })));
    status(`Found ${list.length} small ONNX chat models. Pick one, then press "Load model". Sizes are on each model's Hugging Face page.`);
  } catch (e) { status(`Could not get the list (the built-in short list stays): ${e.message || e}`); }
}

// Fills the model list from what WebLLM itself says it can run, smallest first (needs the internet for the library).
async function inventoryWebllm() {
  status("Asking WebLLM which models it has...");
  try {
    const webllm = await import("https://esm.run/@mlc-ai/web-llm");
    const list = webllm.prebuiltAppConfig.model_list
      .filter((m) => !/embed|snowflake/i.test(m.model_id))
      .sort((a, b) => (a.vram_required_MB || 0) - (b.vram_required_MB || 0));
    $("model").replaceChildren(...list.map((m) => Object.assign(document.createElement("option"), { value: m.model_id, textContent: `${m.model_id}  (needs about ${Math.round(m.vram_required_MB || 0)} MB of GPU memory)` })));
    const wanted = $("model").querySelector('option[value="Qwen2.5-0.5B-Instruct-q4f16_1-MLC"]');
    if (wanted) wanted.selected = true;
    status(`WebLLM lists ${list.length} models, smallest first. Pick one, then press "Load model".`);
  } catch (e) { status(`Could not get the WebLLM list: ${e.message || e}`); }
}
MODELS.webllm = WEBLLM_SUGGEST;
fillModels();

$("env").addEventListener("click", async () => {
  const lines = [`Browser: ${navigator.userAgent}`, `Secure page (needed for WebGPU): ${window.isSecureContext}`, `Memory hint (GB, capped at 8): ${navigator.deviceMemory ?? "unknown"}`, `CPU threads: ${navigator.hardwareConcurrency ?? "unknown"}`];
  if (typeof LanguageModel === "undefined") {
    lines.push("Chrome built-in AI: NOT in this browser (needs desktop Chrome 148+ or a Chromebook Plus)");
  } else {
    try { lines.push(`Chrome built-in AI: ${await LanguageModel.availability(CHROME_OPTIONS)}`); } catch (e) { lines.push(`Chrome built-in AI error: ${e.message}`); }
  }
  if (navigator.gpu) {
    try {
      const adapter = await navigator.gpu.requestAdapter();
      lines.push(adapter ? "WebGPU: available" : "WebGPU: present but no adapter");
    } catch (e) { lines.push(`WebGPU error: ${e.message}`); }
  } else { lines.push("WebGPU: NOT available (WebLLM and the GPU option will not work here)"); }
  status(lines.join("\n"));
});

$("load").addEventListener("click", async () => {
  const engine = $("engine").value;
  const model = $("custom").value.trim() || $("model").value;
  generate = null;
  $("run").disabled = true;
  const started = performance.now();
  status(`Loading with ${engine}...`);
  try {
    if (engine === "chrome") {
      if (typeof LanguageModel === "undefined") { status("This browser has no built-in AI (LanguageModel is missing)."); return; }
      status("Asking Chrome if the built-in AI is available...");
      const availability = await LanguageModel.availability(CHROME_OPTIONS);
      status(`Chrome says: ${availability}.${availability === "available" ? "" : " Starting the model download if needed. This can take several minutes with no progress shown at first. To watch it, open chrome://on-device-internals in another tab."}`);
      if (availability === "unavailable") { status("Chrome says the built-in AI is unavailable on this device. Common causes: a work or school policy turns it off (check chrome://policy), too little free disk, or not enough GPU or RAM. chrome://on-device-internals shows more."); return; }
      // Creating a session (after this click) starts the model download if needed.
      const first = await LanguageModel.create({ ...CHROME_OPTIONS, monitor(m) { m.addEventListener("downloadprogress", (e) => status(`Downloading Gemini Nano ${Math.round(e.loaded * 100)}%`)); } });
      status("Model is ready.");
      first.destroy();
      // A fresh session for each assignment, so one assignment never leaks into the next.
      generate = async (messages) => {
        const session = await LanguageModel.create({ ...CHROME_OPTIONS, initialPrompts: [messages[0]] });
        try { return await session.prompt(messages[1].content); } finally { session.destroy(); }
      };
    } else if (engine === "webllm") {
      const webllm = await import("https://esm.run/@mlc-ai/web-llm");
      const known = webllm.prebuiltAppConfig.model_list.map((m) => m.model_id);
      if (!known.includes(model)) { status(`WebLLM does not list "${model}".\nIt lists ${known.length} models, for example:\n${known.filter((id) => /qwen|gemma|llama-3.2/i.test(id)).slice(0, 25).join("\n")}`); return; }
      const eng = await webllm.CreateMLCEngine(model, { initProgressCallback: (p) => status(`Loading ${model}\n${p.text}`) });
      generate = async (messages, max) => (await eng.chat.completions.create({ messages, max_tokens: max, temperature: 0.3 })).choices[0].message.content;
    } else {
      const tjs = await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers");
      const device = engine === "tjs-webgpu" ? "webgpu" : "wasm";
      const pipe = await tjs.pipeline("text-generation", model, { device, dtype: "q4", progress_callback: (p) => { if (p.status === "progress") status(`Loading ${model}\n${p.file} ${Math.round(p.progress)}%`); } });
      generate = async (messages, max) => (await pipe(messages, { max_new_tokens: max, do_sample: false }))[0].generated_text.at(-1).content;
    }
    $("run").disabled = false;
    status(`Loaded ${model} in ${((performance.now() - started) / 1000).toFixed(1)} s. Press "Run assignments".`);
    $("summary").dataset.load = ((performance.now() - started) / 1000).toFixed(1);
  } catch (e) { status(`Could not load: ${e.message || e}`); }
});

$("run").addEventListener("click", async () => {
  const fixtures = await (await fetch("../tests/fixtures/assignments.json")).json();
  const n = Math.min(Math.max(Number($("count").value) || 6, 1), fixtures.length);
  if (running) return; // a second click or a second copy of this script must not start a second run
  running = true;
  results = [];
  $("rows").tBodies[0].replaceChildren();
  $("run").disabled = true;
  for (let i = 0; i < n; i += 1) {
    const f = fixtures[i];
    const body = buildSuggestBody({ model: "local", kind: f.kind, text: f.text, count: 4, maxTokens: 400 });
    status(`Running ${i + 1} of ${n}: ${f.name}`);
    const t = performance.now();
    let reply = "";
    let outcome = "";
    try {
      reply = await generate(body.messages, body.max_tokens);
      const read = readSuggestReply(reply, 4);
      outcome = read.trustedAdult ? "safety word" : read.steps ? `ok (${read.steps.length} steps)` : `rejected: ${read.fallback}${explainRejection(reply) ? ` (${explainRejection(reply)})` : ""}`;
    } catch (e) { outcome = `error: ${e.message || e}`; }
    const seconds = (performance.now() - t) / 1000;
    results.push({ name: f.name, seconds, outcome, reply });
    const row = $("rows").tBodies[0].insertRow();
    [f.name, seconds.toFixed(1), outcome].forEach((v) => { row.insertCell().textContent = v; });
    const cell = row.insertCell();
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = reply.slice(0, 80).replace(/\n/g, " / ");
    const full = document.createElement("pre");
    full.textContent = reply; // whole reply, line breaks kept
    details.append(summary, full);
    cell.append(details); // textContent: model text is never HTML
  }
  const ok = results.filter((r) => r.outcome.startsWith("ok")).length;
  const avg = results.reduce((s, r) => s + r.seconds, 0) / results.length;
  $("summary").textContent = `Model: ${$("custom").value.trim() || $("model").value}\nEngine: ${$("engine").value}\nLoad time: ${$("summary").dataset.load} s\nUsable step lists: ${ok} of ${results.length}\nAverage seconds per assignment: ${avg.toFixed(1)}`;
  status(`Done. ${results.length} assignments run once each.`);
  running = false;
  $("run").disabled = false;
  $("copy").disabled = false;
});

$("copy").addEventListener("click", async () => {
  const text = `${$("summary").textContent}\n\n${results.map((r) => `${r.name} | ${r.seconds.toFixed(1)}s | ${r.outcome}\n${r.reply}\n`).join("\n")}`;
  try { await navigator.clipboard.writeText(text); status("Copied."); } catch { status("Could not copy. Select the summary text by hand."); }
});
