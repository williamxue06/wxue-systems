# Lab 6 verification

Use the walkthrough in [README.md](README.md). Record what you observed after each check. The third column holds expectations and can be used to compare with the actual result.

| Check | Actual result and evidence | Expected result |
|---|---|---|
| Create tables and apply policies | Verified in hosted Supabase SQL Editor. Both tables returned `relrowsecurity = true`. | Both application tables show RLS enabled. |
| Seed test accounts | Verified in hosted Supabase. A has 3 seeded sets and B has 2. | A has three sets and B has two before test saves. |
| Run and explain queries 1–3 | Ran all three in hosted Supabase. See results below. | Recent sets use time order, daily counts join the tables, and highest weight groups by exercise. Record each result below. |
| Sign in as A and save sets | Account A signed in to the local app backed by hosted Supabase. The user’s screenshot showed the three seeded sets across two days. The user saved Lab A step-up at 0 lb × 8 and confirmed it survived refresh. The hosted drill also counted the new fourth set. | History and Last time update. Refresh preserves sets. Identical deliberate saves create distinct records. |
| Sign in as B after switching accounts | Verified from the user’s screenshot. B showed only its two dumbbell chest press sets (30 lb × 10 and 25 lb × 12), with no Account A sets in History. | B sees B’s rows only. A’s distinctive exercise is absent from B’s history and Last time. |
| Test sign-out and switch accounts | Pending | Private history disappears on sign-out and switching accounts loads the other account’s history. |
| SQL drill, before, disabled and restored | Verified in hosted Supabase. B saw 2 sets before, 6 including 4 from A while RLS was disabled in the transaction, then 2 again after restoration. An independent query confirmed RLS enabled on both tables. | B sees foreign sets only while RLS is disabled inside the transaction. Both tables finish with RLS enabled. |
| Cross-owner insert checks | Verified in hosted SQL Editor while acting as B. Both attempted inserts were rejected. | The forged owner fails its RLS check. The mismatched workout and owner fail the composite foreign key. |
| Exercise lookup, valid and no match | Pending | Matches are selectable. An empty result gives feedback and leaves manual entry available. |
| Exercise lookup, provider error and timeout | Pending | The route returns 502 or 504 with a readable message. Manual entry remains available. |
| Invalid and valid form values | Pending | Invalid values stay visible with field errors and create no row. A weight of 0 is accepted. |
| Browser log import, if applicable | Pending | An explicit import preserves dates and values and a repeat import does not duplicate sets in that account. |
| 375px layout and keyboard | Pending | Form and history fit without horizontal scrolling. Inputs remain labelled and the save flow returns focus to Reps. |
| Vercel verification | Production build was Ready. The public site displayed the Repbook sign-in form and its lookup route returned five squat suggestions. The user signed in as Account A on the live site and confirmed that Lab A step-up appeared in History. | The deployed build supports sign-in, persistence and lookup. |
| GitHub submission | Lab implementation pushed to GitHub. Course submission is pending. | Committed files and the verified deployment link open from GitHub. |

## Local checks already run

- All 14 automated tests passed, including provider failure, malformed response and timeout handling. The Next.js production build passed.
- The locally running production build returned HTTP 200 and five live wger suggestions for “squat,” HTTP 200 with an empty list for a made-up term, and HTTP 400 for a one-character term.
- The schema, seed, queries and RLS drill ran in a local PostgreSQL runtime with simulated Supabase Auth roles. Reapplying the seed produced no duplicates. The three queries returned 3, 2 and 2 rows from the seed.
- In the local drill, A saw 3 sets and B saw 2. With RLS temporarily disabled, B saw 5 sets, including 3 belonging to A. Restoring RLS brought B’s view back to 2 sets with no foreign rows. A forged owner failed the RLS check, and a set pointing to another owner’s workout failed the composite foreign key.
- Local database checks covered anonymous reads, writes scoped to the current account, rolling back a failed batch, retrying the same set without a duplicate, and deliberately saving two sets with identical values.

## SQL outputs

- Query 1 returned cable lateral raise (17.5 lb × 10), goblet squat (35 lb × 8), then cable lateral raise (15 lb × 10). The latest cable lateral raise was 2.5 lb heavier at the same reps.
- Query 2 returned one set on November 28 and two on November 26 for Account A.
- Query 3 returned maximum weights of 35 lb for goblet squat and 17.5 lb for cable lateral raise. Total reps were 8 and 20, respectively.

## Two-account drill evidence

- A’s distinctive test exercise
- B’s distinctive test exercise
- Hosted SQL immediately before the temporary disable: A saw four sets, B saw two, and both saw zero foreign sets.
- Hosted SQL with RLS off inside the transaction: B saw six sets, four from A.
- Hosted SQL after RLS was restored: B saw two sets, zero from A. An independent database query confirmed RLS was enabled on both tables.
- Cross-owner insert outcomes
- Evidence paths or links (redact credentials, account identifiers and session details)

## Deployment and submission

- [GitHub implementation commit](https://github.com/williamxue06/wxue-systems/commit/1365e4756e388620aae8885855dc3011b647945a)
- [Vercel production site](https://repbook-workout-log.vercel.app/)
- Deployment and public lookup verified December 3, 2026.
