# Lab 8: An AI feature in Repbook

Feature: **Describe your set** fill. A signed-in lifter types a note such as "bench press 135 lbs 8 reps", and the
model (Groq, `openai/gpt-oss-20b`) fills the Exercise, Weight, and Reps fields for review. It never saves on its own.

| Deliverable | Where |
|---|---|
| Spec and cost estimate | [specs/ai-feature.md](../../specs/ai-feature.md) |
| Eval cases (16 rows) | [specs/ai-eval.csv](../../specs/ai-eval.csv) |
| Eval results (5 runs, summary at top) | [specs/ai-eval-results.md](../../specs/ai-eval-results.md) |
| Prompt (versioned) | [app/prompts/parse-workout.ts](../../app/prompts/parse-workout.ts) |
| Server route | [app/src/app/api/parse-workout/route.ts](../../app/src/app/api/parse-workout/route.ts) |
| Model call and Zod schema | [app/src/lib/parse-workout.ts](../../app/src/lib/parse-workout.ts) |
| Eval script (`npm run eval`) | [app/scripts/run-eval.ts](../../app/scripts/run-eval.ts) |
| Reflection | [reflection.md](reflection.md) |
| Deployed app | https://repbook-workout-log.vercel.app/ |

The Groq key lives only in `app/.env.local` (git-ignored) and in Vercel Environment Variables.
