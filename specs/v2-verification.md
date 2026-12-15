# Version 2 Verification (S7–S9): December 15, 2026

Branch `feature/v2-chat-charts-stats-edit`, [pull request #4](https://github.com/williamxue06/wxue-systems/pull/4).
Tested on the Vercel preview of commit `98c5c62`:
https://repbook-workout-log-git-feature-v2-chat-cha-859ed4-williamxue06.vercel.app

## Automated checks

- Vitest: 63 tests pass (7 files), including S7 chat route and summary, S8 chart data and S9 weekly stats.
- Production build: `next build --webpack` passes, including TypeScript checks.
- GitHub Actions `test` check and the Vercel preview build passed on the branch.
- Chat eval, 17 cases ([chat-eval-results.md](chat-eval-results.md)): run 3 on prompt v2 scored 16/17. #8 misread the
  weekly volume (5,085 lb instead of 4,485 lb); runs 1 and 2 passed that case.
- The production build's browser files contain no `GROQ_API_KEY`, no `api.groq.com`, and no chat prompt text.

## Preview checks by the student

The student signed in on the preview and reported that everything on this checklist looked good:

- Logging a set, with history and Last time updating.
- Saved plans: starting a plan fills the form without saving.
- AI text fill: fills the fields without saving.
- Weekly stats (S9): Monday-to-Sunday week shown (Dec 14 – Dec 20, 2026). The test account had no sets that week, so
  all four totals showed 0.
- Progress chart (S8): exercise picker, tooltip and table view. The test account's only day of data gave a single
  point (Dec 3, 0 lb, a Lab 6 bodyweight set).
- Workout chat (S7): answers from the account's history; refuses a request to save a set.

## Setup issue found and fixed

The first preview showed "Repbook needs its Supabase settings before you can sign in." The Supabase and Groq
environment variables were set for Production only. The student added Preview to all four in Vercel and redeployed the
same commit; the preview then worked. No code change was needed.

## Not checked

- Two-account check of the chat (asking one account about another's data) was not reported. Row level security was
  checked with automated tests and the chat eval's other-user cases only.
- Weekly stats and the chart with several days of data this week were not checked in the preview (covered by tests).
- Full keyboard and screen-reader checks.
- The live production site: these features reach it only after pull request #4 is merged.
