import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
vi.mock("../../../lib/supabase", () => ({ supabase: { auth: { getUser: (t: string) => getUser(t) } } }));
const { POST } = await import("./route");

function call(text: unknown, token: string | null = "good-token") {
  return POST(new Request("http://localhost/api/parse-workout", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ text }),
  }));
}

function groqReply(content: unknown) {
  return Response.json({
    choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) } }],
    usage: { prompt_tokens: 200, completion_tokens: 50 },
  });
}

const ok = { status: "ok", exercise: "Bench press", weightLb: 135, reps: 8, question: null };

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  vi.stubEnv("GROQ_MODEL", "openai/gpt-oss-20b");
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AI workout parser route", () => {
  it("returns the validated set and sends the key only to Groq", async () => {
    const groq = vi.fn().mockResolvedValue(groqReply(ok));
    vi.stubGlobal("fetch", groq);

    const response = await call("bench press 135 lbs 8 reps");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(ok);
    const [url, init] = groq.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer test-key");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("openai/gpt-oss-20b");
    expect(body.response_format.json_schema.strict).toBe(true);
    expect(body.messages.at(-1)).toEqual({ role: "user", content: "bench press 135 lbs 8 reps" });
  });

  it("passes a clarification request through when reps are missing", async () => {
    const reply = { status: "needs_clarification", exercise: "Bicep curls", weightLb: 25, reps: null, question: "How many reps?" };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqReply(reply)));
    expect(await (await call("bicep curls 25 lbs")).json()).toEqual(reply);
  });

  it("rejects requests that are not signed in, without calling Groq", async () => {
    const groq = vi.fn();
    vi.stubGlobal("fetch", groq);
    expect((await call("squat 225 x 5", null)).status).toBe(401);
    getUser.mockResolvedValue({ data: { user: null }, error: new Error("bad token") });
    expect((await call("squat 225 x 5", "bad")).status).toBe(401);
    expect(groq).not.toHaveBeenCalled();
  });

  it.each(["", "   ", "x".repeat(301), 42])("rejects invalid input %#", async text => {
    const groq = vi.fn();
    vi.stubGlobal("fetch", groq);
    expect((await call(text)).status).toBe(400);
    expect(groq).not.toHaveBeenCalled();
  });

  it("explains when the API key is missing", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    const response = await call("squat 225 x 5");
    expect(response.status).toBe(503);
    expect((await response.json()).error).toContain("not set up");
  });

  it("returns 502 when Groq fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 500 })));
    const response = await call("squat 225 x 5");
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("by hand");
  });

  it("returns 429 with a wait message when Groq is rate limited", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("slow down", { status: 429 })));
    const response = await call("squat 225 x 5");
    expect(response.status).toBe(429);
    expect((await response.json()).error).toContain("Wait a minute");
  });

  it.each([
    ["not JSON", "here is your set: squat"],
    ["wrong shape", { exercise: "Squat" }],
    ["out-of-range reps", { ...ok, reps: 0 }],
    ["ok status with a missing field", { ...ok, reps: null }],
  ])("returns 502 on a schema mismatch (%s)", async (_label, content) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(groqReply(content)));
    const response = await call("squat 225 x 5");
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("could not be read");
  });

  it("never includes the API key in a response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const text = await (await call("squat 225 x 5")).text();
    expect(text).not.toContain("test-key");
  });
});
