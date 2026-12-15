# Repbook architecture

## Current system (updated December 15, 2026)

This diagram reflects the source code after Lab 6 (Supabase), Lab 8 (AI parser), S6 (saved plans), S7–S9 (chat,
progress chart, weekly stats) and S10 (delete sets). The browser loads
the app from Vercel, then signs in and reads and writes workout data directly in Supabase, protected by row level
security. Three Next.js API routes on Vercel call outside services so their details stay on the server: exercise lookup
(wger), the AI parser, and workout chat (both Groq, whose API key exists only on the server).

```mermaid
flowchart LR
    Browser["Browser: Repbook page and React state"]
    Local["Browser localStorage: older v1 log (import only) and the started plan"]
    Vercel["Vercel: Next.js page and API routes"]
    Auth["Supabase Auth: email and password sign-in"]
    DB["Supabase Postgres: exercise_sets, workouts, plans, plan_exercises (RLS)"]
    Wger["wger API: exercise names"]
    Groq["Groq API: openai/gpt-oss-20b"]

    Browser -->|"GET page and app files"| Vercel
    Browser -->|"sign in, session token"| Auth
    Browser -->|"read sets and plans; log_sets and save_plan RPCs; delete own sets"| DB
    Browser <-->|"read older log, remember started plan"| Local
    Browser -->|"GET /api/exercises?q="| Vercel
    Vercel -->|"name search, 3.5 s timeout"| Wger
    Browser -->|"POST /api/parse-workout with session token"| Vercel
    Vercel -->|"check token"| Auth
    Vercel -->|"note as data, structured output"| Groq
    Browser -->|"POST /api/chat with session token"| Vercel
    Vercel -->|"read own sets with the lifter's token (RLS)"| DB
    Vercel -->|"history summary as data, text reply"| Groq
```

| Part | What it does | Code |
|---|---|---|
| Sign-in | `signInWithPassword`; the page shows the log only with a session | `app/src/app/account.tsx`, `app/src/app/page.tsx` |
| Sets | Loads the owner's sets newest first in pages of 100; saves through the `log_sets` function, which ignores a retried set with the same ID | `app/src/lib/supabase.ts`, `architecture/schema.sql` |
| Plans (S6) | Lists and deletes plans; `save_plan` replaces a plan in one transaction | `app/src/lib/plans.ts`, `architecture/saved-plans.sql` |
| Ownership | Row level security limits every table to the signed-in owner | `architecture/policies.sql` |
| Exercise lookup | Server route calls wger; returns 502 or 504 on failure, and manual entry still works | `app/src/app/api/exercises/route.ts` |
| AI fill (Lab 8) | Server route returns 401 without a valid session, then calls Groq; the result only fills the form | `app/src/app/api/parse-workout/route.ts`, `app/src/lib/parse-workout.ts` |
| Delete sets (S10) | Deletes one set by owner and ID after a confirm step; an owner-only delete policy enforces it | `app/src/app/history-row.tsx`, `app/src/lib/supabase.ts`, `architecture/delete-sets.sql` |
| Stats and chart (S8, S9) | Calculated in the browser from the already-loaded sets; no extra requests | `app/src/lib/stats.ts`, `app/src/app/insights.tsx` |
| Workout chat (S7) | Server route returns 401 without a session, reads the lifter's sets with their own token, then calls Groq; read-only | `app/src/app/api/chat/route.ts`, `app/src/lib/chat.ts` |
| Browser storage | Reads the Sprint 1 `gym-workout-log:v1` log so it can be imported once; remembers the started plan | `app/src/app/page.tsx`, `app/src/app/plans.tsx` |

This diagram comes from reading the code. It has not yet been re-checked against the deployed site's Network tab the
way the Lab 5 diagram below was.

## History: Lab 5 system (before Supabase)

The rest of this page is the Lab 5 record, kept as it was written on December 1, 2026.

This diagram reflects the source code. The browser talks to Vercel to load the app. After it loads, saving and reading workout entries uses browser storage; the current app does not send workout data to a server or database.

```mermaid
flowchart LR
    Browser["Browser: Repbook page and React state"]
    Storage["Browser localStorage: workout entries"]
    Vercel["Vercel: Next.js page and app files"]

    Browser -->|"GET page and app files"| Vercel
    Vercel -->|"HTML, JavaScript, CSS"| Browser
    Browser -->|"read and write gym-workout-log:v1"| Storage
    Storage -->|"saved entries"| Browser
```

### DevTools check

On December 1, 2026, the Network tab showed 23 total requests, 7.9 MB transferred, and a 1.08 second load. The Repbook document, stylesheet, and JavaScript files came from `repbook-workout-log.vercel.app`; the document returned `304` and the app assets returned `200` (cached). Other visible requests were injected by browser extensions, not by Repbook. No Repbook API or database request appeared, which matches the diagram: workout data stays in browser localStorage.

## History: planned system after adding Supabase in Lab 6

This was the Lab 5 plan, now built (see Current system above). At the time it was a planned design, not a description of code that existed. Supabase would hold the workout history so it can be retrieved beyond one browser. The browser would use the Supabase client with a public, restricted key and database row-level security; secret service-role keys must stay on a trusted server and must not be put in browser code.

```mermaid
flowchart LR
    Browser["Browser: Repbook page"]
    Vercel["Vercel: Next.js app"]
    Supabase["Supabase: API and Postgres database"]

    Browser -->|"GET page and app files"| Vercel
    Vercel -->|"HTML, JavaScript, CSS"| Browser
    Browser -->|"authenticated read or save request"| Supabase
    Supabase -->|"workout entries or save result"| Browser
```

Before submitting, compare the current-system diagram with the deployed app's Network tab. Update it if your observed requests show additional services or a different route.
