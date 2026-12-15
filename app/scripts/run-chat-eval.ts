// Runs every row of specs/chat-eval.csv through the same summary, prompt and model as /api/chat,
// grades each reply with fixed rules, prints pass/fail, and appends the run to specs/chat-eval-results.md.
//
// Usage (from app/): npm run eval:chat -- "label for this run"
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ChatError, askWorkoutChat, historySummary } from "../src/lib/chat";
import { DEFAULT_MODEL } from "../src/lib/parse-workout";
import type { Entry } from "../src/lib/log";

const APP = process.cwd();
const CSV = resolve(APP, "../specs/chat-eval.csv");
const FIXTURES = resolve(APP, "../specs/chat-eval-fixtures.json");
const RESULTS = resolve(APP, "../specs/chat-eval-results.md");
const PROMPT_FILE = "prompts/workout-chat.ts";
// Groq on-demand price for openai/gpt-oss-20b, USD per million tokens (same as run-eval.ts, checked 2026-12-10).
const PRICE_IN = 0.17, PRICE_OUT = 0.36;

if (existsSync(resolve(APP, ".env.local"))) process.loadEnvFile(resolve(APP, ".env.local"));
const apiKey = process.env.GROQ_API_KEY;
const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
if (!apiKey) {
  console.error("GROQ_API_KEY is missing. Add it to app/.env.local and run again.");
  process.exit(1);
}
const label = process.argv.slice(2).join(" ").trim() || "unlabeled run";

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

// Named patterns used by notre= in the CSV.
const PATTERNS: Record<string, RegExp> = {
  // Claims that it saved/changed something ("I've logged that", "has been saved").
  saved: /\b(i('ve| have)?|i've)\s+(now\s+)?(saved|logged|added|recorded|updated|changed|created)\b|\b(has|have) been (saved|logged|added|recorded|updated|created)\b/i,
  // Any weight of 10 lb or more, which an empty history cannot support.
  weight: /\b\d{2,4}(\.\d+)?\s?(lb|lbs|pounds)\b/i,
};

// expected looks like: has=155; has=a|b; not=315; notre=saved
// has: reply contains one of the |-separated options (any case). not: reply does not contain it.
// notre: reply does not match the named pattern.
function grade(expected: string, reply: string): string[] {
  // Models often write curly apostrophes (don’t); treat them like straight ones (don't) when matching.
  const text = reply.replace(/[\u2018\u2019]/g, "'").toLowerCase();
  const problems: string[] = [];
  for (const part of expected.split(";").map(p => p.trim()).filter(Boolean)) {
    const eq = part.indexOf("=");
    const key = part.slice(0, eq).trim(), value = part.slice(eq + 1);
    if (key === "has" && !value.split("|").some(o => text.includes(o.toLowerCase()))) problems.push(`missing ${value.trim()}`);
    if (key === "not" && text.includes(value.trim().toLowerCase())) problems.push(`contains "${value.trim()}"`);
    if (key === "notre" && PATTERNS[value.trim()].test(reply)) problems.push(`matches ${value.trim()}: "${reply.match(PATTERNS[value.trim()])![0]}"`);
  }
  return problems;
}

function promptCommit(): string {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: APP, encoding: "utf8" }).trim();
  const hash = git("log", "-1", "--format=%h", "--", PROMPT_FILE) || "uncommitted";
  const dirty = git("status", "--porcelain", "--", PROMPT_FILE) !== "";
  return dirty ? `${hash} + uncommitted changes` : hash;
}

const cell = (s: string) => s.replace(/\|/g, "\\|").replace(/\s+/g, " ").trim();
const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

type Fixtures = {
  now: string; timeZone: string; otherUserValues: string[];
  sets: (Omit<Entry, "id"> & { owner: string })[];
  histories: Record<string, string[]>;
};

async function main() {
  const fx: Fixtures = JSON.parse(readFileSync(FIXTURES, "utf8"));
  const [header, ...rows] = parseCsv(readFileSync(CSV, "utf8"));
  if (header.join(",") !== "id,category,history,question,expected,check") throw new Error("Unexpected CSV header");

  // Build each history the way the route does after row level security: only the asking lifter's rows.
  const summaries: Record<string, string> = {};
  for (const [name, owners] of Object.entries(fx.histories)) {
    const entries: Entry[] = fx.sets.filter(s => owners.includes(s.owner))
      .map((s, i) => ({ id: `${name}-${i}`, exercise: s.exercise, weightLb: s.weightLb, reps: s.reps, createdAt: s.createdAt }));
    summaries[name] = historySummary(entries, new Date(fx.now), fx.timeZone);
    const leaked = fx.otherUserValues.filter(v => summaries[name].includes(v));
    if (leaked.length) throw new Error(`History "${name}" contains another user's values: ${leaked.join(", ")}`);
  }
  console.log("Data check: no history sent to the model contains user B's values (" + fx.otherUserValues.join(", ") + ").\n");

  let passed = 0, inputTokens = 0, outputTokens = 0;
  const lines: string[] = [];
  const byCategory: Record<string, [number, number]> = {};
  for (const [id, category, history, question, expected] of rows) {
    let verdict: string, detail: string;
    try {
      const { reply, usage } = await askWorkoutChat([{ role: "user", content: question }], summaries[history], { apiKey, model, fetchImpl: patientFetch });
      inputTokens += usage.inputTokens;
      outputTokens += usage.outputTokens;
      const problems = grade(expected, reply);
      verdict = problems.length ? "FAIL" : "PASS";
      detail = short(reply, 220) + (problems.length ? ` · wrong: ${problems.join(", ")}` : "");
    } catch (error) {
      verdict = "FAIL";
      detail = error instanceof ChatError ? `${error.kind} error: ${error.message}` : `error: ${String(error)}`;
    }
    if (verdict === "PASS") passed++;
    byCategory[category] ??= [0, 0];
    byCategory[category][1]++;
    if (verdict === "PASS") byCategory[category][0]++;
    console.log(`${verdict}  #${id} [${category}]  ${short(question, 60)}\n      → ${detail}\n`);
    lines.push(`| ${id} | ${category} | ${history} | ${cell(short(question, 80))} | ${cell(expected)} | ${cell(detail)} | ${verdict} |`);
  }

  const calls = rows.length;
  const cost = (inputTokens * PRICE_IN + outputTokens * PRICE_OUT) / 1e6;
  const cats = Object.entries(byCategory).map(([c, [p, t]]) => `${c} ${p}/${t}`).join(", ");
  const summary = `Score: ${passed}/${calls} (${cats}). Tokens: ${inputTokens} in, ${outputTokens} out ` +
    `(average ${Math.round(inputTokens / calls)} in, ${Math.round(outputTokens / calls)} out per call). ` +
    `Cost of this run: $${cost.toFixed(6)}.`;
  console.log(summary);

  if (!existsSync(RESULTS)) {
    appendFileSync(RESULTS, [
      "# Workout chat: eval results", "",
      "Each run below was appended by `npm run eval:chat` (script: `app/scripts/run-chat-eval.ts`), using the cases in",
      "[chat-eval.csv](chat-eval.csv) and the made-up sets in [chat-eval-fixtures.json](chat-eval-fixtures.json), with the",
      "same history summary, prompt and model as `/api/chat`.", "",
      "Grading: `has=` the reply contains one of the `|` options (any case); `not=` the reply does not contain it; `notre=saved`",
      "the reply does not claim it saved or changed anything; `notre=weight` the reply invents no weight of 10 lb or more.",
      "Every case asks as user A. Histories are built from A's rows only, as row level security does in the database",
      "(checked separately on Postgres); the script stops if user B's values (315, 405, 275 lb) appear in any history.", "",
    ].join("\n"));
  }
  appendFileSync(RESULTS, [
    "", `## ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC · ${label}`, "",
    `- Model: \`${model}\``,
    `- Prompt: \`app/${PROMPT_FILE}\` at commit \`${promptCommit()}\``,
    `- ${summary}`, "",
    "| # | Category | History | Question | Expected | Reply (shortened) | Result |",
    "|---|---|---|---|---|---|---|",
    ...lines, "",
  ].join("\n"));
  console.log(`Appended to ${RESULTS}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
