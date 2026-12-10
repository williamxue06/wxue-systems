import { z } from "zod";
import { PARSE_WORKOUT_PROMPT } from "../../prompts/parse-workout";

export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
export const DEFAULT_MODEL = "openai/gpt-oss-20b";
export const MAX_INPUT = 300;
const TIMEOUT_MS = 15000;

// Zod checks the model's answer at runtime before the app uses it.
export const ParsedSet = z.object({
  status: z.enum(["ok", "needs_clarification", "not_a_workout"]),
  exercise: z.string().trim().min(1).max(80).nullable(),
  weightLb: z.number().min(0).max(2000).nullable(),
  reps: z.number().int().min(1).max(1000).nullable(),
  question: z.string().max(200).nullable(),
}).refine(
  set => set.status !== "ok" || (set.exercise !== null && set.weightLb !== null && set.reps !== null),
  { message: "An ok result must include exercise, weight, and reps." },
);
export type ParsedSet = z.infer<typeof ParsedSet>;

// The same shape as JSON Schema, sent to Groq so strict mode constrains the output.
const JSON_SCHEMA = {
  type: "object",
  properties: {
    status: { type: "string", enum: ["ok", "needs_clarification", "not_a_workout"] },
    exercise: { type: ["string", "null"] },
    weightLb: { type: ["number", "null"] },
    reps: { type: ["integer", "null"] },
    question: { type: ["string", "null"] },
  },
  required: ["status", "exercise", "weightLb", "reps", "question"],
  additionalProperties: false,
};

export type Usage = { inputTokens: number; outputTokens: number };

/** Errors whose message is safe to show the user. `kind` picks the HTTP status. */
export class ParseError extends Error {
  constructor(public kind: "config" | "upstream" | "timeout" | "schema" | "busy", message: string) {
    super(message);
  }
}

export async function parseWorkoutText(text: string, options: {
  apiKey: string | undefined;
  model?: string;
  fetchImpl?: typeof fetch;
}): Promise<{ result: ParsedSet; usage: Usage }> {
  if (!options.apiKey) throw new ParseError("config", "AI fill is not set up yet. Enter your set by hand.");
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
          { role: "system", content: PARSE_WORKOUT_PROMPT },
          { role: "user", content: text },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "parsed_set", strict: true, schema: JSON_SCHEMA },
        },
        temperature: 0,
        reasoning_effort: "low",
        max_completion_tokens: 1024,
      }),
    });
  } catch {
    if (timeout.aborted) throw new ParseError("timeout", "The AI took too long to answer. Try again or enter your set by hand.");
    throw new ParseError("upstream", "Could not reach the AI service. Try again or enter your set by hand.");
  }
  if (response.status === 429) {
    throw new ParseError("busy", "AI fill is busy right now. Wait a minute and try again, or enter your set by hand.");
  }
  if (!response.ok) {
    throw new ParseError("upstream", "The AI service returned an error. Try again or enter your set by hand.");
  }

  const payload = await response.json().catch(() => null);
  const content: unknown = payload?.choices?.[0]?.message?.content;
  let parsed: unknown;
  try {
    parsed = typeof content === "string" ? JSON.parse(content) : undefined;
  } catch {
    parsed = undefined;
  }
  const checked = ParsedSet.safeParse(parsed);
  if (!checked.success) {
    throw new ParseError("schema", "The AI's answer could not be read. Enter your set by hand.");
  }
  return {
    result: checked.data,
    usage: {
      inputTokens: Number(payload?.usage?.prompt_tokens) || 0,
      outputTokens: Number(payload?.usage?.completion_tokens) || 0,
    },
  };
}
