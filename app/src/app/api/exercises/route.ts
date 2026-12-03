const SEARCH_URL = "https://wger.de/api/v2/exerciseinfo/";
const TIMEOUT_MS = 3500;
const ENGLISH_LANGUAGE_ID = 2;

export async function GET(request: Request) {
  const term = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (term.length < 2 || term.length > 80) {
    return Response.json({ error: "Enter 2–80 characters to look up an exercise." }, { status: 400 });
  }

  const url = new URL(SEARCH_URL);
  url.search = new URLSearchParams({ name__search: term, language__code: "en", limit: "5" }).toString();
  const timeout = AbortSignal.timeout(TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      cache: "no-store", redirect: "error", signal: timeout,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error("Exercise provider returned an error");

    const payload = await response.json();
    const results: unknown = payload?.results;
    if (!Array.isArray(results)) throw new Error("Unexpected exercise response");

    const names = new Set<string>();
    for (const result of results) {
      const translations: unknown = result?.translations;
      if (!Array.isArray(translations)) throw new Error("Unexpected exercise translations");
      const english = translations.find(item => item?.language === ENGLISH_LANGUAGE_ID);
      if (!english) continue;
      if (typeof english.name !== "string") throw new Error("Unexpected exercise name");
      const name = english.name.trim();
      if (name.length > 0 && name.length <= 80) names.add(name);
      if (names.size >= 5) break;
    }
    return Response.json({ names: [...names] });
  } catch {
    const error = timeout.aborted
      ? "Exercise lookup timed out. You can still enter the name yourself."
      : "Exercise lookup is unavailable. You can still enter the name yourself.";
    return Response.json({ error }, { status: timeout.aborted ? 504 : 502 });
  }
}
