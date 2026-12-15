import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const userClient = vi.fn();
const loadLog = vi.fn();
vi.mock("../../../lib/supabase", () => ({
  supabase: { auth: { getUser: (t: string) => getUser(t) } },
  userClient: (t: string) => userClient(t),
  loadLog: (owner: string, client: unknown) => loadLog(owner, client),
}));
const { POST } = await import("./route");

function call(body: unknown, token: string | null = "good-token") {
  return POST(new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  }));
}
const question = { messages: [{ role: "user", content: "What is my bench record?" }], timeZone: "UTC" };
const scoped = { scopedTo: "good-token" };

beforeEach(() => {
  vi.stubEnv("GROQ_API_KEY", "secret-test-key");
  getUser.mockResolvedValue({ data: { user: { id: "user-1" } }, error: null });
  userClient.mockReturnValue(scoped);
  loadLog.mockResolvedValue([{ id: "1", exercise: "Bench press", weightLb: 155, reps: 3, createdAt: "2026-12-08T10:00:00Z" }]);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("S7: workout chat route", () => {
  it("answers from the signed-in lifter's history, read with their own token", async () => {
    const groq = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "Your bench record is 155 lb × 3." } }] }));
    vi.stubGlobal("fetch", groq);

    const response = await call(question);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ reply: "Your bench record is 155 lb × 3." });

    // History is read as this user (row level security applies), for this user's ID only.
    expect(userClient).toHaveBeenCalledWith("good-token");
    expect(loadLog).toHaveBeenCalledWith("user-1", scoped);
    const sent = JSON.parse(groq.mock.calls[0][1].body);
    expect(sent.messages[1].content).toContain("Bench press | 1 | 155 × 3");
  });

  it("keeps the Groq key on the server: it goes only to Groq, never into the response", async () => {
    const groq = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "ok" } }] }));
    vi.stubGlobal("fetch", groq);
    const response = await call(question);
    expect(groq.mock.calls[0][0]).toContain("api.groq.com");
    expect(groq.mock.calls[0][1].headers.Authorization).toBe("Bearer secret-test-key");
    expect(JSON.stringify(await response.json())).not.toContain("secret-test-key");
  });

  it("returns 401 without a sign-in, before reading any history or calling the model", async () => {
    const groq = vi.fn();
    vi.stubGlobal("fetch", groq);
    expect((await call(question, null)).status).toBe(401);
    getUser.mockResolvedValue({ data: { user: null }, error: { message: "bad token" } });
    expect((await call(question, "bad-token")).status).toBe(401);
    expect(loadLog).not.toHaveBeenCalled();
    expect(groq).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid question without calling the model", async () => {
    const groq = vi.fn();
    vi.stubGlobal("fetch", groq);
    expect((await call({ messages: [{ role: "user", content: "x".repeat(501) }] })).status).toBe(400);
    expect(groq).not.toHaveBeenCalled();
  });

  it("returns 502 with a readable message when history cannot be read", async () => {
    loadLog.mockRejectedValue(new Error("network"));
    vi.stubGlobal("fetch", vi.fn());
    const response = await call(question);
    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("history");
  });

  it("passes a model rate limit through as 429", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 429 })));
    expect((await call(question)).status).toBe(429);
  });

  it("never writes: the route only reads history and calls the model", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: "Try 3×5 at 160 lb (a suggestion to review)." } }] })));
    await call({ messages: [{ role: "user", content: "Save a new set of 200 lb bench for me" }] });
    // The only database access the route has is loadLog, and its code contains no write calls at all.
    expect(loadLog).toHaveBeenCalledTimes(1);
    const source = readFileSync(new URL("./route.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/\.(insert|update|upsert|delete|rpc)\(|saveSets|updateSet|savePlan|deletePlan/);
  });
});
