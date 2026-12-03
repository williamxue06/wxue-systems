# Lab 6 walkthrough

## Create and configure Supabase

1. In the [Supabase dashboard](https://supabase.com/dashboard), create a project for the lab and wait for it to finish provisioning. Use test data for the drill. Keep the database password in your password manager.
2. In SQL Editor, run [schema.sql](../../architecture/schema.sql) once on the new database. Then run [policies.sql](../../architecture/policies.sql). Check in Table Editor that both `workouts` and `exercise_sets` have row-level security (RLS) enabled. RLS limits which rows a signed-in user can read or insert.
3. In Authentication → Users, create two test email/password users and confirm their emails in the dashboard. Keep credentials private and use the test accounts only for this lab. Repbook signs in users created in Supabase.
4. Copy the IDs for A and B from Authentication → Users. In the SQL Editor, use those IDs in a private copy of [seed.sql](../../architecture/seed.sql), then run it. Keep the repository’s placeholder IDs.
5. In `app/`, copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` to the project URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the publishable key. The project’s Connect dialog and Settings → API Keys have these values. Use only the publishable key for this app. Keep passwords, secret keys, service-role keys, and real test-account details out of Git. See the [Supabase API keys guide](https://supabase.com/docs/guides/getting-started/api-keys).
6. From `app/` run `pnpm install` and `pnpm dev`. Open the displayed address and sign in as A. Restart the dev server if you change environment settings.

## Query the data

Run each question in [queries.sql](queries.sql) in SQL Editor with Account A’s ID substituted privately. Capture the results and explain them in [verification.md](verification.md). SQL Editor runs with privileges different from the app. Use the next section to check what real accounts can see.

## Run the two-account drill

1. Keep two browser profiles open on the same Repbook site. Sign in as A in one and B in the other. Save a distinct exercise in each, such as “Lab A step-up” and “Lab B row.” Refresh both. Record what appears in History and Last time when you enter both names. Sign out and back in to test the session boundary.
2. In SQL Editor on the test-only project, substitute the two test UUIDs in [rls-drill.sql](rls-drill.sql). Run the entire script together while the browser drill is idle. It temporarily disables RLS inside one database transaction, observes B’s view while it is disabled, reenables both tables and checks B again. The transaction prevents the disabled state from being committed to the hosted database. If your editor runs only selected text, select the whole script. If a session reports an aborted transaction, run `rollback;` in that session.
3. Record the before, during and after counts and the two insert-test notices. The disabled phase happens in SQL under the authenticated role with B’s user ID, while the browser checks use actual Supabase sign-ins.
4. Independently verify the final table settings using the query below and refresh both browser sessions. Record observations in [verification.md](verification.md).

```sql
select relname, relrowsecurity
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('workouts', 'exercise_sets')
order by relname;
```

## Check exercise lookup and failure handling

- Sign in and enter “squat” under Exercise, then select **Look up exercise**. Choose a result, then save a set. Try a made-up exercise name and check the empty result. Only the search term is sent to the [wger exercise directory](https://wger.readthedocs.io/en/latest/api/api.html) by the Next.js server.
- Run `pnpm test` in `app/` for controlled provider failures. The exercise route tests simulate a non-success response, malformed data, and a request stopped by its timeout. Record the test output.
- To check the browser fallback, block **only** `*/api/exercises*` in DevTools request blocking, then search. Verify the error message and save a set with a manually typed exercise. Unblock the route and retry a lookup. The browser check covers a blocked app request. The automated tests cover a failed provider call behind Repbook’s server.

## Deploy and submit

1. Run `pnpm test` and `pnpm build` in `app/`. From the repository root, review `git status --short` and `git diff --check`. Confirm that `git check-ignore app/.env.local` prints the file path and that no personal details or secrets appear in the staged files.
2. In the existing Vercel project, confirm that the connected GitHub repository and production branch are correct, the Root Directory is `app`, and the framework preset is Next.js. Add both Supabase variables under Settings → Environment Variables for Production. Add Preview values if using a preview deployment. New values apply to new deployments. See the [Vercel build settings](https://vercel.com/docs/builds/configure-a-build) and [environment variable guide](https://vercel.com/docs/environment-variables).
3. Commit the lab work and push to the branch connected to Vercel. Let Vercel build the commit. Open the deployment URL and verify sign-in, saving, refresh, account isolation and exercise lookup.
4. Record the observed results and deployment URL in [verification.md](verification.md). Write your own [reflection](reflection.md) and commit and push the evidence. Submit the GitHub and verified Vercel links in the course’s submission page using its required format.
