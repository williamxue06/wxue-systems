# Gym Workout Log v1, spec

## Intent

For individual lifters who track workouts in phone notes, spreadsheets, or memory and forget previous weights and reps
mid-workout. The job: when logging an exercise at the gym, quickly see what was lifted last time and record today's
weight and reps, without relying on memory. Evidence and requirements: [discovery/requirements.md](../discovery/requirements.md)
and the three interviews linked there.

## Stories and acceptance criteria

See [specs/user-stories.md](user-stories.md):

- **S1 (FR-1)** Log a performed set
- **S2 (FR-3)** Review past performance
- **S3 (FR-2)** Keep entries after refresh
- **S4 (NFR-1)** Use a phone during a workout
- **S5 (FR-4)** See last time beside the form

## Screens and flow

- Flow: [design/flow.md](../design/flow.md)
- Chosen mockup: [Mockup A, "Last time" form](../design/mockups/mockup-a-last-time.html). Reasons: [design/decision.md](../design/decision.md)

One phone-friendly page:

- Heading and a "Log a set" form with labels **Exercise**, **Weight (lb)**, **Reps**, and a **Save set** button.
- A **Last time** box under Exercise when that exercise has been logged before (S5).
- History, newest first, with an empty-state prompt before the first save.
- A note that entries are saved in this browser only.
- After a successful save, keep exercise and weight, clear reps, and return focus to reps for the next set.
- After a failed validation or save, keep all form values.

**Input rules:** trim the exercise name and require 1–80 characters. Weight is required, finite, 0–2000 inclusive, with
at most two decimals, in pounds. Reps is a required whole number from 1 to 1000. These are data-validation limits, not
training advice.

## Data

Stored in the browser's local storage under the versioned key `gym-workout-log:v1`, as `{ version: 1, entries: [...] }`.

| Field | Type | Notes |
|---|---|---|
| `id` | string | Unique, random; keeps identical sets separate |
| `exercise` | string | Trimmed, 1–80 characters |
| `weightLb` | number | 0–2000, up to two decimals |
| `reps` | integer | 1–1000 |
| `createdAt` | string | ISO timestamp set at save time |

Rules: load only in the browser; validate the loaded structure and every value. If stored data is unreadable, show a
recovery message, disable saving, and keep the original value. Update the visible history only after storage succeeds.
Render exercise names as text. Storage is per browser profile and site; clearing browser data removes history. A real
database comes in Lab 6.

## Decisions already made

- **Stack:** Next.js (TypeScript) with Tailwind, Vitest for tests, deployed to Vercel with Root Directory `app`.
- **Browser storage for v1:** no accounts or setup (NFR-1, P3 wanted minimal setup); a database waits for Lab 6.
- **One entry per set**, with no workout-session object, which keeps the data model simple.
- **Mockup A layout:** previous result beside the form, because all three interviewees forgot past numbers and P1 asked
  for exactly this ([decision](../design/decision.md)).
- **Production build uses `next build --webpack`:** the default Turbopack build failed in the build environment
  ([verification](v1-verification.md)).

## Considered and rejected

- **Mockup B (pick from an exercise list):** assumes a fixed weekly routine, which the interviews did not confirm.
- **Mockup C (today's session view):** needs a new session object in storage; its "Repeat last set" idea is kept for later.
- **Optional saved workout days (e.g. Chest Day):** the student's idea; valuable but adds a new data type and screens.
  Planned for Sprint 2 with the data model ([decision](../design/decision.md)).
- **+/− steppers from Mockup A:** left out of this build to keep the change small; typing the numbers still works.
- **Accounts and a cloud database now:** would add sign-up friction before the core logging flow is proven.

## Out of scope for v1

Rest timers, repeat-session shortcuts, saved workout days, exercise swaps, progression recommendations, charts, editing
or deleting entries, accounts, cloud synchronization, and AI features.

## Open questions

- Will lifters keep logging during real workouts, or stop after a few sessions? (The riskiest assumption; not yet tested.)
- Should exercise names be picked from a list to avoid near-duplicates like "Lat pulldown" vs "Lat pull down"?
- Do lifters need kilograms as well as pounds?
- Is losing history when browser data is cleared acceptable until accounts arrive?

## Verification and deployment

Checks to run (results in [v1-verification.md](v1-verification.md)):

1. Save Cable lateral raise, 17.5 lb, 10 reps; confirm one dated history entry.
2. Save another identical set; confirm two separate entries.
3. Save a different exercise; confirm newest-first ordering.
4. Refresh; confirm all entries remain unchanged.
5. Try blank exercise, whitespace, negative or blank weight, and zero or fractional reps; confirm errors and no new
   entry. Confirm 0 lb is accepted.
6. Check storage failures and malformed stored data; confirm honest errors and no silent data loss.
7. Check keyboard use and a 375-pixel phone layout.
8. Type an exercise already logged; confirm the Last time box shows the newest result. Type a new exercise; confirm no box.

Deployed November 19, 2026: https://repbook-workout-log.vercel.app/. A public URL does not make browser-local
histories shared.
