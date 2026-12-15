import { z } from "zod";
import { WORKOUT_CHAT_PROMPT } from "../../prompts/workout-chat";
import type { Entry } from "./log";
import { dayKey, normalizeName, weeklyStats } from "./stats";
import { DEFAULT_MODEL, GROQ_URL } from "./parse-workout";
import { MAX_QUESTION, MAX_TURNS, type ChatMessage } from "./chat-limits";

export { MAX_QUESTION, MAX_TURNS };
const MAX_EXERCISES = 30;
const RECENT_SETS = 25;
const TIMEOUT_MS = 20000;

/** What the browser may send. Checked on the server before anything else happens. */
export const ChatRequest = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(MAX_TURNS).refine(
    m => m.at(-1)?.role === "user" && m.at(-1)!.content.length <= MAX_QUESTION,
    { message: `The last message must be a question of up to ${MAX_QUESTION} characters.` },
  ),
  timeZone: z.string().max(64).optional(),
});

/** Returns the zone only if this runtime recognizes it, so a bad value cannot break date formatting. */
export function safeTimeZone(zone: string | undefined): string | undefined {
  if (!zone) return undefined;
  try { new Intl.DateTimeFormat("en-CA", { timeZone: zone }); return zone; } catch { return undefined; }
}

// Exercise names are typed by the lifter. Angle brackets are swapped so a name cannot close the <history> block.
const clean = (s: string) => s.replace(/</g, "‹").replace(/>/g, "›").replace(/\s+/g, " ").trim();

/**
 * A compact, read-only summary of one lifter's sets for the model: totals, this week, each exercise's
 * heaviest set, and the most recent sets. Bounded in size so a long history does not raise the cost.
 */
export function historySummary(entries: Entry[], now: Date = new Date(), timeZone?: string): string {
  if (!entries.length) return "No sets logged yet.";
  const sorted = [...entries].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const day = (e: Entry) => dayKey(e.createdAt, timeZone);
  const week = weeklyStats(entries, now, timeZone);
  const lines = [
    `Today: ${dayKey(now, timeZone)}. Weights in lb.`,
    `All time: ${entries.length} sets from ${day(sorted.at(-1)!)} to ${day(sorted[0])}.`,
    `This week (${week.start} to ${week.end}, Monday to Sunday): ${week.workouts} workout days, ${week.sets} sets, ${week.reps} reps, volume ${week.volumeLb} lb.`,
    "",
    "Exercises (most recent first): name | sets logged | heaviest set (personal record) | most recent set",
  ];

  const groups = new Map<string, Entry[]>();
  for (const e of sorted) {
    const k = normalizeName(e.exercise);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  for (const sets of [...groups.values()].slice(0, MAX_EXERCISES)) {
    const best = sets.reduce((b, e) => e.weightLb > b.weightLb || (e.weightLb === b.weightLb && e.reps > b.reps) ? e : b);
    const last = sets[0];
    lines.push(`- ${clean(last.exercise)} | ${sets.length} | ${best.weightLb} × ${best.reps} on ${day(best)} | ${last.weightLb} × ${last.reps} on ${day(last)}`);
  }
  if (groups.size > MAX_EXERCISES) lines.push(`(${groups.size - MAX_EXERCISES} older exercises not shown)`);

  lines.push("", `Most recent ${Math.min(RECENT_SETS, sorted.length)} sets: date | exercise | weight × reps`);
  for (const e of sorted.slice(0, RECENT_SETS)) lines.push(`- ${day(e)} | ${clean(e.exercise)} | ${e.weightLb} × ${e.reps}`);
  return lines.join("\n");
}

export class ChatError extends Error {
  constructor(public kind: "config" | "upstream" | "timeout" | "schema" | "busy", message: string) {
    super(message);
  }
}

const Reply = z.string().trim().min(1);

/** Asks Groq one question. Text only: the model is given no tools, so it has no way to change data. */
export async function askWorkoutChat(messages: ChatMessage[], summary: string, options: {
  apiKey: string | undefined;
  model?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ reply: string; usage: { inputTokens: number; outputTokens: number } }> {
  if (!options.apiKey) throw new ChatError("config", "Workout chat is not set up yet.");
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(GROQ_URL, {
      method: "POST",
      signal: timeout,
      headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model || DEFAULT_MODEL,
        messages: [
          { role: "system", content: WORKOUT_CHAT_PROMPT },
          { role: "system", content: `<history>\n${summary}\n</history>` },
          ...messages,
        ],
        temperature: 0.3,
        reasoning_effort: "low",
        max_completion_tokens: 1500,
      }),
    });
  } catch {
    if (timeout.aborted) throw new ChatError("timeout", "The assistant took too long to answer. Try again.");
    throw new ChatError("upstream", "Could not reach the assistant. Try again.");
  }
  if (response.status === 429) throw new ChatError("busy", "The assistant is busy right now. Wait a minute and try again.");
  if (!response.ok) throw new ChatError("upstream", "The assistant returned an error. Try again.");

  const payload = await response.json().catch(() => null);
  const checked = Reply.safeParse(payload?.choices?.[0]?.message?.content);
  if (!checked.success) throw new ChatError("schema", "The assistant's answer could not be read. Try again.");
  return {
    reply: checked.data.slice(0, 4000),
    usage: {
      inputTokens: Number(payload?.usage?.prompt_tokens) || 0,
      outputTokens: Number(payload?.usage?.completion_tokens) || 0,
    },
  };
}
