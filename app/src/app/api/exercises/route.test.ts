import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

function lookup(term: string) {
  return GET(new Request(`http://localhost/api/exercises?q=${encodeURIComponent(term)}`));
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("exercise lookup", () => {
  it("uses the provider's English name search and returns only matching result names", async () => {
    const fetchProvider = vi.fn().mockResolvedValue(Response.json({
      results: [{ translations: [
        { language: 1, name: "Kniebeugen" },
        { language: 2, name: "Squats", description: "<p>Provider HTML</p>" },
      ] }],
    }));
    vi.stubGlobal("fetch", fetchProvider);

    const response = await lookup(" squat ");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ names: ["Squats"] });
    const [url, options] = fetchProvider.mock.calls[0];
    expect(url.origin).toBe("https://wger.de");
    expect(url.searchParams.get("name__search")).toBe("squat");
    expect(options.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns an empty list when the provider finds no matches", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ results: [] })));
    expect(await (await lookup("zzzxqlabnoexercise")).json()).toEqual({ names: [] });
  });

  it("rejects an invalid term before calling the provider", async () => {
    const fetchProvider = vi.fn();
    vi.stubGlobal("fetch", fetchProvider);

    expect((await lookup("x")).status).toBe(400);
    expect(fetchProvider).not.toHaveBeenCalled();
  });

  it.each([503, 200])("handles provider status %i with an unusable response", async status => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Unavailable", { status })));
    const response = await lookup("squat");

    expect(response.status).toBe(502);
    expect((await response.json()).error).toContain("enter the name yourself");
  });

  it("aborts a slow provider request and returns a timeout response", async () => {
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    vi.stubGlobal("fetch", vi.fn((_url, { signal }: RequestInit) =>
      new Promise((_, reject) => signal?.addEventListener("abort", () => reject(signal.reason)))
    ));

    const pendingResponse = lookup("squat");
    controller.abort();
    const response = await pendingResponse;

    expect(timeout).toHaveBeenCalledWith(3500);
    expect(response.status).toBe(504);
    expect((await response.json()).error).toContain("timed out");
  });
});
