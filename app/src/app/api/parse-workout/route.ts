import { supabase } from "../../../lib/supabase";
import { MAX_INPUT, ParseError, parseWorkoutText } from "../../../lib/parse-workout";

const STATUS = { config: 503, upstream: 502, timeout: 504, schema: 502, busy: 429 } as const;

// Runs only on the server. The Groq key is read here and never sent to the browser.
export async function POST(request: Request) {
  // Only signed-in Repbook users may spend API tokens.
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!supabase || !token) {
    return Response.json({ error: "Sign in to use AI fill." }, { status: 401 });
  }
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return Response.json({ error: "Sign in to use AI fill." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > MAX_INPUT) {
    return Response.json({ error: `Describe your set in 1–${MAX_INPUT} characters.` }, { status: 400 });
  }

  try {
    const { result } = await parseWorkoutText(text, {
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL,
    });
    return Response.json(result);
  } catch (err) {
    if (err instanceof ParseError) {
      return Response.json({ error: err.message }, { status: STATUS[err.kind] });
    }
    return Response.json({ error: "AI fill failed. Enter your set by hand." }, { status: 500 });
  }
}
