# AI workout parser: eval results

Each run below was appended by `npm run eval` (script: `app/scripts/run-eval.ts`), using the cases in
[ai-eval.csv](ai-eval.csv) and the same prompt and model as `/api/parse-workout`. Each run records the commit of
`app/prompts/parse-workout.ts` it used, so the score can be traced back to the exact prompt.

Grading: `status` must match exactly; `exercise` passes if the name contains one of the listed words (any case);
`weight` passes within 1 lb; `reps` must match exactly. Only the fields listed in `expected` are checked.
