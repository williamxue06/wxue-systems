import { loadLog, supabase, userClient } from "../../../lib/supabase";
import { ChatError, ChatRequest, askWorkoutChat, historySummary, safeTimeZone } from "../../../lib/chat";

const STATUS = { config: 503, upstream: 502, timeout: 504, schema: 502, busy: 429 } as const;

// Runs only on the server. The Groq key is read here and never sent to the browser.
// This route only reads: it has no code path that inserts, updates or deletes anything.
export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!supabase || !token) return Response.json({ error: "Sign in to use workout chat." }, { status: 401 });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Sign in to use workout chat." }, { status: 401 });

  const body = ChatRequest.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Ask a question of up to 500 characters." }, { status: 400 });
  }

  // Read history as the lifter, with their own token, so row level security returns only their sets.
  let summary: string;
  try {
    const entries = await loadLog(data.user.id, userClient(token));
    summary = historySummary(entries, new Date(), safeTimeZone(body.data.timeZone));
  } catch {
    return Response.json({ error: "Could not read your workout history. Try again." }, { status: 502 });
  }

  try {
    const { reply } = await askWorkoutChat(body.data.messages, summary, {
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL,
    });
    return Response.json({ reply });
  } catch (err) {
    if (err instanceof ChatError) return Response.json({ error: err.message }, { status: STATUS[err.kind] });
    return Response.json({ error: "Something went wrong. Try again." }, { status: 500 });
  }
}
