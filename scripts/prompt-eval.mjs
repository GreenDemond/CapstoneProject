// npm run eval:prompts. Reads EVAL_URL, EVAL_MODEL, EVAL_KEY (and optionally EVAL_RUNS, EVAL_ONLY, EVAL_PAUSE_MS)
// from the environment. The key is never printed or stored. See SETUP.md, "Check the AI prompts".
import { mkdirSync, writeFileSync } from "node:fs";
import { loadCases, filterCases, runEval, summaryTable, resultsMarkdown, scrub, MAX_RUNS, DEFAULT_PAUSE_MS } from "./prompt-eval/lib.mjs";

const { EVAL_URL: url, EVAL_MODEL: model, EVAL_KEY: key } = process.env;
if (!url || !model || !key) {
  console.error("Set EVAL_URL, EVAL_MODEL and EVAL_KEY first. Steps are in SETUP.md, \"Check the AI prompts\".");
  process.exit(1);
}
let address;
try {
  address = new URL(url);
} catch {
  console.error("EVAL_URL is not a web address.");
  process.exit(1);
}
const local = ["127.0.0.1", "localhost", "[::1]"].includes(address.hostname);
if (address.protocol !== "https:" && !local) {
  console.error("EVAL_URL must start with https:// so the key is not sent in the clear.");
  process.exit(1);
}
const runs = Math.min(Math.max(Number.parseInt(process.env.EVAL_RUNS ?? "1", 10) || 1, 1), MAX_RUNS);
const parsedPause = Number.parseInt(process.env.EVAL_PAUSE_MS ?? "", 10);
const pauseMs = Number.isFinite(parsedPause) && parsedPause >= 0 ? parsedPause : DEFAULT_PAUSE_MS;
const cases = filterCases(loadCases(), process.env.EVAL_ONLY);
if (cases.length === 0) {
  console.error("EVAL_ONLY matched no case.");
  process.exit(1);
}

console.log(`Sending to ${address.host} with model ${model}: ${cases.length} case(s), ${runs} run(s) each, one request at a time.`);
const outcome = await runEval({ url, model, key, cases, runs, pauseMs, log: (text) => console.log(`  ${scrub(text, key)}`) });

const date = new Date().toISOString().slice(0, 16).replace(":", "").replace("T", "-");
const slug = model.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40);
const folder = new URL("../eval-results/", import.meta.url);
mkdirSync(folder, { recursive: true });
const base = `${date}-${slug}`;
const text = resultsMarkdown({ ...outcome, model, host: address.host, runs, date });
writeFileSync(new URL(`${base}.md`, folder), scrub(text, key));
writeFileSync(new URL(`${base}.json`, folder), scrub(JSON.stringify({ model, host: address.host, runs, ...outcome }, null, 2), key));

console.log(`\n${scrub(summaryTable(outcome.results), key)}\n`);
if (outcome.stopped) {
  console.log(`Stopped early: ${outcome.line}`);
}
console.log(`Replies saved in eval-results/${base}.md`);
process.exit(outcome.stopped === "busy" ? 3 : outcome.stopped ? 2 : outcome.results.some((r) => r.problems.length > 0) ? 4 : 0);
