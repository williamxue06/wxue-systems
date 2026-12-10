# AI workout parser: eval results

Each run below was appended by `npm run eval` (script: `app/scripts/run-eval.ts`), using the cases in
[ai-eval.csv](ai-eval.csv) and the same prompt and model as `/api/parse-workout`. Each run records the commit of
`app/prompts/parse-workout.ts` it used, so the score can be traced back to the exact prompt.

Grading: `status` must match exactly; `exercise` passes if the name contains one of the listed words (any case);
`weight` passes within 1 lb; `reps` must match exactly. Only the fields listed in `expected` are checked.

## 2026-12-10 19:45 UTC · Run 1: baseline prompt

- Model: `openai/gpt-oss-20b`
- Prompt: `app/prompts/parse-workout.ts` at commit `abc6191`
- Score: 12/13. Tokens: 4240 in, 727 out (average 326 in, 56 out per call). Cost of this run: $0.000983.

| # | Input | Expected | Got | Result |
|---|---|---|---|---|
| 1 | bench press 135 lbs 8 reps | status=ok; exercise=bench; weight=135; reps=8 | ok: bench press, 135 lb, 8 reps | PASS |
| 2 | squat 225 x 5 | status=ok; exercise=squat; weight=225; reps=5 | ok: squat, 225 lb, 5 reps | PASS |
| 3 | bicep curls 25 lbs | status=needs_clarification; exercise=curl; weight=25 | needs_clarification: bicep curls, 25 lb, – reps (asks: "How many reps did you perform?") | PASS |
| 4 | deadlift 100kg 3 reps | status=ok; exercise=deadlift; weight=220.46; reps=3 | ok: deadlift, 220.46 lb, 3 reps | PASS |
| 5 | OHP 95x6 | status=ok; exercise=ohp\|overhead\|shoulder press\|military; weight=95; reps=6 | ok: Overhead Press, 95 lb, 6 reps | PASS |
| 6 | benchpres 155 lbs for 10 rpes | status=ok; exercise=bench; weight=155; reps=10 | ok: benchpress, 155 lb, 10 reps | PASS |
| 7 | dumbel rows 50 pounds 12 reps | status=ok; exercise=row; weight=50; reps=12 | ok: dumbel rows, 50 lb, 12 reps | PASS |
| 8 | pull ups 10 reps | status=ok; exercise=pull; weight=0; reps=10 | schema error: The AI's answer could not be read. Enter your set by hand. | FAIL |
| 9 | curls | status=needs_clarification | needs_clarification: –, – lb, – reps (asks: "What weight and reps did you do for curls?") | PASS |
| 10 | squat 3x5 at 185 | status=ok; exercise=squat; weight=185; reps=5 | ok: squat, 185 lb, 5 reps | PASS |
| 11 | leg press 10 270 | status=ok; exercise=leg press; weight=270; reps=10 | ok: leg press, 270 lb, 10 reps | PASS |
| 12 | Today was rough, slept badly, but got to the gym around 6pm and aft… | status=ok; exercise=pulldown\|pull down\|pull-down; weight=120; reps=11 | ok: lat pulldowns, 120 lb, 11 reps | PASS |
| 13 | incline dumbbell press, sixty pounds, eight reps | status=ok; exercise=incline; weight=60; reps=8 | ok: incline dumbbell press, 60 lb, 8 reps | PASS |
