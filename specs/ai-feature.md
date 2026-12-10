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

_Filled in from the eval token counts below._
