// Runs every row of specs/ai-eval.csv through the same prompt and model as
// /api/parse-workout, prints pass/fail per row, and appends the run to
// specs/ai-eval-results.md.
//
// Usage (from app/): npm run eval -- "label for this run"
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { DEFAULT_MODEL, ParseError, parseWorkoutText, type ParsedSet } from "../src/lib/parse-workout";

const APP = process.cwd(); // npm run always starts in app/
const CSV = resolve(APP, "../specs/ai-eval.csv");
const RESULTS = resolve(APP, "../specs/ai-eval-results.md");
const PROMPT_FILE = "prompts/parse-workout.ts";
// Groq on-demand price for openai/gpt-oss-20b, USD per million tokens
// (console.groq.com/docs/model/openai/gpt-oss-20b, checked 2026-12-10).
const PRICE_IN = 0.17, PRICE_OUT = 0.36;

if (existsSync(resolve(APP, ".env.local"))) process.loadEnvFile(resolve(APP, ".env.local"));
const apiKey = process.env.GROQ_API_KEY;
const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
if (!apiKey) {
  console.error("GROQ_API_KEY is missing. Add it to app/.env.local and run again.");
  process.exit(1);
}
const label = process.argv.slice(2).join(" ").trim() || "unlabeled run";

// Groq's free tier allows only a few thousand tokens per minute. When it answers
// 429, wait as long as its retry-after header says and try again (at most 3 times),
// so a rate limit is never counted as a wrong answer.
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
const patientFetch: typeof fetch = async (url, init) => {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, init);
    if (response.status !== 429 || attempt === 3) return response;
    const wait = Math.min(Number(response.headers.get("retry-after")) || 20, 65);
    console.log(`  (rate limited by Groq; waiting ${wait}s, retry ${attempt + 1} of 3)`);
    await sleep(wait * 1000);
  }
};

// Minimal CSV reader: commas, double-quoted fields, "" escapes.
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some(f => f !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some(f => f !== "")) rows.push(row);
  return rows;
}

// expected looks like: status=ok; exercise=bench|chest press; weight=135; reps=8
// Only the keys listed are checked.
function grade(expected: string, got: ParsedSet): string[] {
  const problems: string[] = [];
  for (const part of expected.split(";").map(p => p.trim()).filter(Boolean)) {
    const [key, value] = part.split("=").map(s => s.trim());
    if (key === "status" && got.status !== value) problems.push(`status ${got.status}`);
    if (key === "exercise") {
      const name = (got.exercise ?? "").toLowerCase();
      if (!value.split("|").some(option => name.includes(option.toLowerCase()))) problems.push(`exercise "${got.exercise}"`);
    }
    if (key === "weight" && (got.weightLb === null || Math.abs(got.weightLb - Number(value)) > 1)) problems.push(`weight ${got.weightLb}`);
    if (key === "reps" && got.reps !== Number(value)) problems.push(`reps ${got.reps}`);
  }
  return problems;
}

function promptCommit(): string {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: APP, encoding: "utf8" }).trim();
  const hash = git("log", "-1", "--format=%h", "--", PROMPT_FILE) || "uncommitted";
  const dirty = git("status", "--porcelain", "--", PROMPT_FILE) !== "";
  return dirty ? `${hash} + uncommitted changes` : hash;
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ");

async function main() {
  const [header, ...rows] = parseCsv(readFileSync(CSV, "utf8"));
  if (header.join(",") !== "id,input,expected,check") throw new Error("Unexpected CSV header");

  let passed = 0, inputTokens = 0, outputTokens = 0;
  const lines: string[] = [];
  for (const [id, input, expected] of rows) {
    let verdict: string, detail: string;
    try {
      const { result, usage } = await parseWorkoutText(input, { apiKey, model, fetchImpl: patientFetch });
      inputTokens += usage.inputTokens;
      outputTokens += usage.outputTokens;
      const problems = grade(expected, result);
      verdict = problems.length ? "FAIL" : "PASS";
      detail = `${result.status}: ${result.exercise ?? "–"}, ${result.weightLb ?? "–"} lb, ${result.reps ?? "–"} reps` +
        (result.question ? ` (asks: "${result.question}")` : "") + (problems.length ? ` · wrong: ${problems.join(", ")}` : "");
    } catch (error) {
      verdict = "FAIL";
      detail = error instanceof ParseError ? `${error.kind} error: ${error.message}` : `error: ${String(error)}`;
    }
    if (verdict === "PASS") passed++;
    console.log(`${verdict}  #${id}  ${input.slice(0, 60)}  →  ${detail}`);
    lines.push(`| ${id} | ${cell(input.length > 70 ? input.slice(0, 67) + "…" : input)} | ${cell(expected)} | ${cell(detail)} | ${verdict} |`);
  }

  const calls = rows.length;
  const cost = (inputTokens * PRICE_IN + outputTokens * PRICE_OUT) / 1e6;
  const summary = `Score: ${passed}/${calls}. Tokens: ${inputTokens} in, ${outputTokens} out ` +
    `(average ${Math.round(inputTokens / calls)} in, ${Math.round(outputTokens / calls)} out per call). ` +
    `Cost of this run: $${cost.toFixed(6)}.`;
  console.log(`\n${summary}`);

  appendFileSync(RESULTS, [
    "", `## ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${label}`, "",
    `- Model: \`${model}\``,
    `- Prompt: \`app/${PROMPT_FILE}\` at commit \`${promptCommit()}\``,
    `- ${summary}`, "",
    "| # | Input | Expected | Got | Result |",
    "|---|---|---|---|---|",
    ...lines, "",
  ].join("\n"));
  console.log(`Appended to ${RESULTS}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
