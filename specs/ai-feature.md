# AI feature: describe-your-set fill

## Spec

**Extract.** Above the Log a set form, a signed-in lifter can type a short note about one set in their own words
(for example "bench press 135 lbs 8 reps", "squat 225 x 5", or "deadlift 100kg 3 reps"), up to 300 characters, and
select **Fill from text**. The server sends the note to a language model (Groq, `openai/gpt-oss-20b`) and gets back a
fixed-shape JSON object: `status` (`ok`, `needs_clarification`, or `not_a_workout`), `exercise`, `weightLb` (kilograms
converted to pounds), `reps`, and a `question` when something is missing. The server validates it with Zod before
using it. The app copies the values into the normal Exercise, Weight, and Reps fields. **It never saves**: the lifter
checks the values, fixes anything wrong, and selects Save set, where the usual validation (S1) still applies. When
reps or weight are missing (for example "bicep curls 25 lbs"), the app fills what it found, leaves the missing field
blank, and shows the model's short question about what is missing. When the note is not about a set, the app says so
and changes nothing. When the model is wrong, the cost is small: the wrong number sits in an editable field in front
of the lifter before anything is stored. If the model is unavailable, slow, or returns something that fails the schema,
the lifter sees a clear message and can still type the set by hand, as before.

## Where the call lives

- `app/src/app/api/parse-workout/route.ts`: the server route. It checks the Supabase sign-in token so only signed-in
  users spend tokens, checks the input length, and returns 401 / 400 / 502 / 503 / 504 with a plain message.
- `app/src/lib/parse-workout.ts`: the Groq call (strict JSON Schema output) and the Zod schema. The route and the
  eval script both use it, so the eval tests exactly what users get.
- `app/prompts/parse-workout.ts`: the system prompt, versioned in git.
- `GROQ_API_KEY` and `GROQ_MODEL` are read only on the server, from `app/.env.local` locally and from Vercel
  Environment Variables in production. Neither has the `NEXT_PUBLIC_` prefix, so neither reaches the browser.

## Cost estimate

Token counts come from the eval run with the current prompt (run 5 in [ai-eval-results.md](ai-eval-results.md),
prompt v3): 7,032 input and 990 output tokens over 16 calls, an average of **440 input and 62 output tokens per call**.
The output count includes the model's short reasoning, which Groq bills as output.

Price: Groq on-demand rate for `openai/gpt-oss-20b`, from Groq's model page
(console.groq.com/docs/model/openai/gpt-oss-20b, checked 2026-12-10): **$0.17 per million input tokens and $0.36 per
million output tokens**.

| | Calculation | Cost |
|---|---|---|
| Per call | 440 × $0.17/1M + 62 × $0.36/1M = $0.0000748 + $0.0000223 | **≈ $0.000097** |
| Per day (20 uses) | 20 × $0.000097 | ≈ $0.0019 |
| Per month (20 uses/day × 30 days = 600 calls) | 600 × $0.000097 | **≈ $0.06** |
| One full eval run (16 calls, measured) | | $0.0016 |

Notes:
- Some third-party price trackers list a lower rate ($0.075 in / $0.30 out per million), which would give about
  $0.03 per month. I used Groq's own page, which gives the higher number.
- On Groq's free plan these calls are not billed at all; the free plan's limit is the constraint instead. This key
  allowed 8,000 tokens per minute, about 15 parses per minute at ~500 tokens each. Run 3 hit that limit, and the
  route now answers with a "busy, wait a minute" message when it happens.
- The injection defense (prompt v3) added about 56 input tokens per call, roughly $0.0000095 per call, or under a
  cent per month at this volume.

**Is it worth it?** At about six cents a month for 20 uses a day, cost is not the deciding factor. The real cost is a
wrong value reaching the log, and the design keeps that low because the lifter reviews every field before saving.
Whether it saves enough typing to matter is a question for real lifters at the gym. Before moving to a paid plan,
set a monthly spend limit in the Groq console's billing settings.
