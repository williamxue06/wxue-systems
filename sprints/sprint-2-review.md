# Sprint 2 Review

## Report

**Plan goal:** No Sprint 2 plan was written. `sprints/` contains only the Sprint 1 plan and review, and no
`sprint-2-plan.md` appears anywhere in the git history.

**Retrospective goal (written by the student on December 15, 2026, after the sprint ended; not a plan made at the
start):** My goal was to turn Repbook into a workout tracker that saves workouts to Supabase, lets users create workout plans, and uses AI to help fill in workout entries.

**Retrospective goal, expanded (written by the student on December 15, 2026, after the sprint ended):**

> My goal for Sprint 2 was to improve Repbook by adding online workout storage, saved workout plans, and an AI assistant. I wanted users to access their workout history from different devices, follow saved routines, and log exercises faster. I would consider the sprint complete when users could sign in, save workout sets, view their history, create and start workout plans, and use AI to fill in the workout form for review. I also wanted the automated tests to pass and the app to be available on Vercel. I decided to add more features after thinking about how to make Repbook more useful for lifters. I didn’t record my predicted difficulty before the sprint, but my actual difficulty was 3 out of 5.

**Predicted difficulty:** Not recorded before the sprint. **Actual difficulty:** 3 out of 5 (student's rating, also in
retro answer 4).

**What was produced:**

- Saved sets moved from browser storage to a Supabase database with email and password sign-in and owner-only row
  level security: [app/src/lib/supabase.ts](../app/src/lib/supabase.ts), [account.tsx](../app/src/app/account.tsx),
  [schema.sql](../architecture/schema.sql), [policies.sql](../architecture/policies.sql),
  [ERD](../architecture/erd.md), [Lab 6 README](../labs/lab-06/README.md) and
  [verification](../labs/lab-06/verification.md).
- One-time import of Sprint 1 browser-saved sets into the account ([page.tsx](../app/src/app/page.tsx)).
- Exercise name lookup through the wger API, with timeout and error handling
  ([api/exercises/route.ts](../app/src/app/api/exercises/route.ts)).
- S5 "Last time" box beside the form, then a **Use these numbers** button after
  [usability test 1](../design/usability-test-1.md) (commits `6d2520f`, `f4c9e40`).
- Lab 4 design work: three [mockups](../design/mockups/), [design decision](../design/decision.md),
  [process flow](../design/flow.md), EARS [user stories](../specs/user-stories.md) and
  [task checklist](../specs/v1-tasks.md).
- Lab 5 architecture teardown: [diagram](../architecture/diagram.md), [data flow](../architecture/data-flow.md),
  [code-base analysis](../architecture/code-base-analysis.md), [teardown](../labs/lab-05/teardown.md).
- Lab 7 team workflow: GitHub Actions runs the tests on every push and pull request (PR #1), the "N today" count in
  the history heading (PR #2), a preview deploy and a production rollback and restore on Vercel
  ([deploys.md](../labs/lab-07/deploys.md), [team.md](../labs/lab-07/team.md)).
- Lab 8 **Describe your set** AI parser using Groq with a Zod-checked response, signed-in users only, which fills the
  form and never saves: [route](../app/src/app/api/parse-workout/route.ts),
  [prompt](../app/prompts/parse-workout.ts), [spec and cost estimate](../specs/ai-feature.md),
  [16 eval cases](../specs/ai-eval.csv), [5 eval runs](../specs/ai-eval-results.md).
- S6 saved workout plans (PR #3): create, edit, delete and start a plan, with "N of M sets today"
  ([plans.tsx](../app/src/app/plans.tsx), [lib/plans.ts](../app/src/lib/plans.ts),
  [saved-plans.sql](../architecture/saved-plans.sql)).
- Automated tests grew from 6 at the end of Sprint 1 to 38 across 4 test files.
- Lab reflections for Labs 4 to 8 in [labs/](../labs/).

**When the work happened:** 31 commits on `main` between November 24 and December 11, on 6 days: November 29 (1),
November 30 (7), December 1 (2), December 3 (2), December 8 (10) and December 10 (9). The busiest days were
December 8 (Lab 7, PRs #1 and #2) and December 10 (all of Lab 8 and PR #3). There were no commits November 24 to 28,
December 4 to 7, December 9 or December 11. The November 29 commit expanded the Sprint 1 retro answers.

**Where it got stuck:**

- Lab 8 prompt revised twice after evals: v2 (`94784da`) after the baseline failed on a bodyweight set (12/13), and
  v3 (`b9c8b1f`) after a hidden prompt injection succeeded in run 4 (15/16). Run 5 scored 16/16.
- Lab 8 eval run 3 was invalid (6/16) because Groq returned rate-limit errors (HTTP 429); a retry was added in
  `50c61ab` and the run was repeated.
- Lab 7 Part A steps were left incomplete and recorded under a professor-approved individual-work exception
  (`2464f59`).
- [Lab 6 verification](../labs/lab-06/verification.md) still lists two checks as Pending: exercise lookup provider
  errors and timeout, and invalid and valid form values in the hosted app.
- No revert commits appear in this window. One merge commit (`45b8e72`) joined local and GitHub history on
  November 30.

**SDLC phases covered:**

- Analysis: Lab 3 evidence synthesis updated (`63c993c`); FR-5 added to [requirements](../discovery/requirements.md)
  for saved plans.
- Design: Lab 4 mockups, design decision and process flow; S5 and S6 user stories; ERD, schema and policies for the
  Supabase and plans tables.
- Implementation: Supabase sign-in and storage, exercise lookup, S5, the "N today" count, AI fill and S6.
- Testing: 38 automated tests, usability test 1, Lab 6 row level security drill, GitHub Actions checks and 5 AI eval
  runs.
- Deployment: Vercel production and preview deploys, and a rollback and restore recorded in Lab 7.

**Against the plan:** There is no Sprint 2 plan written before the sprint. The completion conditions below come from
the student's retrospective goal, which was written after the sprint:

| Completion condition (retrospective) | What the repo shows |
|---|---|
| Users can sign in | Email and password sign-in in [account.tsx](../app/src/app/account.tsx) (`1365e47`). There is no sign-up screen; accounts are created in Supabase. |
| Users can save workout sets | Sets saved to Supabase through `log_sets` ([supabase.ts](../app/src/lib/supabase.ts)). |
| Users can view their history | History loads from the account, newest first; checked across two accounts in the [Lab 6 verification](../labs/lab-06/verification.md). |
| Users can create and start workout plans | S6 merged in PR #3 (`1a4d0af`) with [plans.tsx](../app/src/app/plans.tsx) and tests in [plans.test.ts](../app/src/lib/plans.test.ts). |
| AI fills the workout form for review | Lab 8 AI fill fills the form and never saves; 16/16 on the final [eval run](../specs/ai-eval-results.md). |
| Automated tests pass | 38 tests pass locally on December 15; GitHub Actions runs them on every push and pull request. |
| App available on Vercel | https://repbook-workout-log.vercel.app/ responds (checked December 15) and is listed in the [Lab 8 README](../labs/lab-08/README.md). No check of saved plans on the live site after the December 10 merge is recorded in the repo. | The
[Sprint 1 retro](sprint-1-review.md) named next steps: show previous results while entering a set, make logging
faster, get feedback on the current version, and add a database and account access. In the repo, S5 shows the last
result beside the form, plans and AI fill add faster ways to fill the form, usability test 1 is recorded, and sets are
stored in Supabase under each account. The Sprint 1 Loom demo is not linked in the repo. Two Lab 6 checks are still
Pending.

## Retro

### 1. Did you hit the goal? Yes, partly, or no, and why.

Yes, I think I reached the goal because Repbook lets users track different exercises and record their sets. It also has an AI assistant that helps enter workout information, making it easier to log a set.

### 2. About how many hours did you spend on this sprint, all in?

I spent about 2 hours on Sprint 2.

### 3. If the plan changed, why?

I decided to add those features later. After giving it more thought, I realized there were more features that could make Repbook useful. I started with the basic workout tracker, then decided to add the database and AI assistant so users could keep their workout history and enter sets more easily.

### 4. Actual difficulty, 1 to 5, and why it differed from what you predicted.

I would rate the difficulty 3 out of 5. AI made the work easier to understand and helped me get through the tasks. There were still a lot of things to complete, and some parts were a little complicated. Having AI help me work through them made the sprint feel manageable.

### 5. What will you change next sprint (or on your next project)?

Next time, I would try adding more features and getting more feedback from users. I think hearing what users like or struggle with would help me decide which features are worth adding. That could make Repbook easier to use and more enjoyable for people tracking their workouts.

### 6. If this system were going into production for your user, what would you do next, and why?

If Repbook were going into production, I would have more users test the app. I think testing with more lifters would give me a better idea of what they like and dislike. I would ask them to log exercises and sets and try the AI assistant, then tell me what felt easy or confusing. Their feedback would help me decide what to improve or add next so the app fits the way people actually track workouts.
