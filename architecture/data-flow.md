# Repbook data flow

## Current flow (updated December 15, 2026)

### When someone opens the app

1. The browser loads the Repbook page and JavaScript from Vercel.
2. `page.tsx` listens to Supabase Auth. Without a session it shows the sign-in form (`account.tsx`, email and password).
3. After sign-in, `loadLog` in `app/src/lib/supabase.ts` reads that owner's rows from `exercise_sets`, newest first, in
   pages of 100. Row level security means the database returns only the signed-in lifter's rows.
4. Saved plans load from `plans` and `plan_exercises` (`app/src/lib/plans.ts`).
5. If this browser still has the Sprint 1 log (`gym-workout-log:v1` in `localStorage`), the page offers to import the
   sets that are not already in the account. The browser copy is never changed.

### When someone saves a set

1. The lifter types the set, or fills it from **Use these numbers**, a started plan, or **Describe your set** (AI). All
   three only fill the form.
2. **Save set** runs `validate` from `app/src/lib/log.ts`. Invalid values show field errors and nothing is sent.
3. `saveSets` calls the `log_sets` database function with a set ID made in the browser. If the save cannot be
   confirmed, the inputs stay and a retry reuses the same ID, so the database does not create a duplicate.
4. On success, the set is added to history and "Last time" updates without a refresh.

### When someone uses AI fill or exercise lookup

- **AI fill:** the browser sends the note and its session token to `/api/parse-workout` on Vercel. The route checks
  the token with Supabase Auth (401 if missing), then sends the note to Groq with the server-only API key. A Zod schema
  checks the reply before it fills the form.
- **Exercise lookup:** the browser calls `/api/exercises?q=`; the route asks wger for up to five names, with a 3.5
  second timeout.

### When someone deletes a set

Delete in a history row asks "Delete this set?" in place. Only **Yes, delete** calls `deleteSet`, which removes the
row matching both the owner and the set ID; the owner-only delete policy refuses any other lifter's row. If no row is
removed, the set stays on screen with an error. On success the set leaves the in-memory list, so history, Last time,
stats and the chart update at once. The day's `workouts` row is kept even if its last set is deleted; nothing in the
app shows or counts it.

### When someone views stats and charts

`app/src/lib/stats.ts` calculates weekly stats (S9) and the progress chart (S8) in the browser from the sets already
loaded, so they update immediately after a save and add no network requests.

### When someone uses workout chat

The browser sends the conversation, its time zone and the session token to `/api/chat`. The route checks the token
with Supabase Auth (401 if missing), reads the lifter's sets using a Supabase client that carries *their* token (so
row level security applies on the server too), builds a bounded summary, and sends it to Groq with the server-only
key. The text reply goes back to the page. The route never writes, and the conversation is not stored.

### Where data lives and what can be lost

Sets and plans live in Supabase Postgres under the lifter's account, so they are available from any browser after
sign-in. Clearing this browser's data removes only the older Sprint 1 log (if not yet imported) and the started-plan
choice. Notes sent to AI fill, and chat questions with a summary of the lifter's history, go to Groq and are not
stored by Repbook. The chat conversation is lost on refresh.

## History: Lab 5 flow (before Supabase)

The rest of this page is the Lab 5 record, kept as written.

### When someone first opens the app

1. The browser requests the Repbook page from the deployed site at Vercel.
2. Next.js returns the page, layout, styles, and JavaScript needed by the browser.
3. React starts the `Home` component in `app/src/app/page.tsx`.
4. The component's `useEffect` reads the `gym-workout-log:v1` key from `localStorage` using `readEntries` in `app/src/lib/log.ts`.
5. The browser shows the saved workout history. If the key is absent, it shows an empty history.

### When someone saves a set

1. The person enters an exercise, weight, and reps, then clicks **Save set**.
2. The form's `onSubmit` handler calls `save` in `app/src/app/page.tsx`.
3. `save` calls `validate` from `app/src/lib/log.ts`. Invalid values are shown in the page and are not saved.
4. For valid values, `save` creates an entry with a random ID and the current date and time, then adds it to the in-memory React state.
5. `persist` in `app/src/lib/log.ts` serializes the entries and writes them to `localStorage` under `gym-workout-log:v1`.
6. React displays the new entry in the history list and a confirmation message.

The save action does not send a request to an app API or database. It writes directly from the browser to that browser's storage.

### Where data lives and what can be lost

Workout entries live in the browser's `localStorage`, under the key `gym-workout-log:v1`. They are not currently stored in a server database or synced between devices. Clearing site data for this browser, using a different browser/device, or losing the browser profile can make the history unavailable. The page also holds a temporary copy of entries in React state while it is open.

The deployed page is served through Vercel. Confirm the actual page and asset requests in Chrome DevTools before finalizing the Lab 5 architecture diagram; this code inspection alone does not establish every network request made by the deployed site.
