# William Xue: Systems Analysis and Design project

## Context

- **My user:** People who lift weights and want a simple phone-friendly workout log.
- **Their problem:** Interviewed lifters forget previous weights and reps, and find notes or spreadsheets awkward during workouts.
- **The system:** A gym workout log for saving exercises, weights, and reps and reviewing dated history.
- **Working alone or in a pair:** Not yet recorded.
- **Status:** Repbook is deployed on Vercel with Supabase for sign-in and data storage. All six user stories (S1–S6) are built and merged, and the 38 automated tests pass (GitHub Actions runs them on every push and pull request). Sprint 2 review is written ([sprints/sprint-2-review.md](sprints/sprint-2-review.md)).

### Completed features

| Story | Feature |
|---|---|
| S1–S3 | Log a set (exercise, weight, reps) with validation, review dated history newest first, and keep entries after refresh |
| S4 | Phone-friendly layout with labeled inputs and numeric keyboards |
| S5 | "Last time" box beside the form, with **Use these numbers** to fill weight and reps |
| S6 | Saved workout plans: create, edit, delete, and start a plan; selecting an exercise fills the form, and the plan shows "N of M sets today" |
| Lab 6 | Supabase database and sign-in, so each lifter's entries follow their account; row level security keeps data owner-only |
| Lab 8 | **Describe your set** AI parser: type a note like "bench press 135 lbs 8 reps" and the fields fill in for review (never saves on its own); 16/16 on the eval set after the prompt-injection fix |

Context first written November 19, 2026, after three interviews confirmed difficulty remembering and finding previous workout results; status updated December 15, 2026. Interview responses are anonymized; no interview recordings are stored here.

## Where the work lives

| What | Link |
|---|---|
| Live app | [Repbook workout log](https://repbook-workout-log.vercel.app/) |
| Requirements | [discovery/requirements.md](discovery/requirements.md) |
| v1 spec | [specs/v1-spec.md](specs/v1-spec.md) |
| Process flow | [design/flow.md](design/flow.md) |
| User stories | [specs/user-stories.md](specs/user-stories.md) |
| v1 task checklist | [specs/v1-tasks.md](specs/v1-tasks.md) |
| Mockups and design decision | [design/mockups/](design/mockups/), [design/decision.md](design/decision.md) |
| Usability test | [design/usability-test-1.md](design/usability-test-1.md) |
| Lab 4 reflection | [labs/lab-04/reflection.md](labs/lab-04/reflection.md) |
| Architecture diagram | [architecture/diagram.md](architecture/diagram.md) and [data flow](architecture/data-flow.md) (current system, updated December 15) |
| Data model | [Lab 6 ERD and normalization check](architecture/erd.md) |
| Database schema and policies | [schema.sql](architecture/schema.sql), [policies.sql](architecture/policies.sql), [saved-plans.sql](architecture/saved-plans.sql) (S6 migration) |
| Lab 6 | [Supabase setup, verification and deployment](labs/lab-06/README.md) |
| Lab 7 | [Team workflow, CI checks, and deploys](labs/lab-07/team.md) |
| AI feature spec | [specs/ai-feature.md](specs/ai-feature.md) |
| AI feature eval | [specs/ai-eval-results.md](specs/ai-eval-results.md) (5 runs; [Lab 8 index](labs/lab-08/README.md)) |
| Sprint plans and reviews | [sprints/](sprints/) |

## Folders

| Folder | What goes in it |
|---|---|
| `labs/` | One folder per lab: `lab-01/` to `lab-08/` |
| `sprints/` | Sprint plans and reviews, written by `/sprint-plan` and `/sprint-review` |
| `discovery/` | Interview notes (names removed) and `requirements.md` |
| `design/` | Flows, mockups, design decisions, usability test notes |
| `specs/` | User stories, feature specs, task lists, AI evals |
| `architecture/` | Architecture diagrams, ERD, SQL schema and policies |
| `app/` | The code for your system |
| `peer-review/` | Your peer code review of a classmate's system |

## Run the workout log

Complete the [Lab 6 Supabase setup](labs/lab-06/README.md) and configure `app/.env.local`. From `app/`, run `pnpm install`, then `pnpm dev` and open the printed local URL. Use `pnpm test` for automated checks and `pnpm build` for a production build. npm equivalents are also available for scripts. The AI parser also needs a Groq API key in `app/.env.local` (never committed); `npm run eval` reruns the AI eval.

For Vercel deployment, import this GitHub repo, set the Root Directory to `app`, and use the Next.js preset. Link the verified public deployment above afterward. Set the Supabase environment variables before deploying the Lab 6 build.
