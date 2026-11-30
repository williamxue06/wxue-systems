# v1 Task Checklist

Tasks from [v1-spec.md](v1-spec.md), each sized at 10–30 minutes and tied to a story in
[user-stories.md](user-stories.md).

**Note on process:** tasks 1–9 were built in a single pass on November 19, 2026 (commit `5a2cfdb`) rather than one
task per commit, and the checklist was written afterwards from the code, tests, and
[verification report](v1-verification.md). Tasks 10–13 were added on November 30 after the
[design decision](../design/decision.md).

## Build

- [x] **1. Set up the Next.js app** in `app/` with TypeScript, Tailwind, and Vitest. *(All stories)*
- [x] **2. Validation rules** for exercise, weight, and reps, with tests. *(S1: valid set creates entry; invalid fields
  show errors; 0 lb accepted)*
- [x] **3. Save and load from browser storage** under `gym-workout-log:v1`, with unique IDs and timestamps, plus tests.
  *(S1: identical sets stay separate; S3: survives refresh)*
- [x] **4. Logging form** with labels, numeric keyboards, field errors, kept inputs, confirmation, and reps cleared
  after saving. *(S1, S4: visible labels and numeric keyboard)*
- [x] **5. History list,** newest first, with exercise, weight in lb, reps, date and time, and an empty state.
  *(S2)*
- [x] **6. Error handling:** storage write failure shows an error with no success message; unreadable data shows a
  recovery message and pauses saving. Logic tested. *(S3)*
- [x] **7. Phone layout** that stacks at narrow widths, plus the "saved in this browser only" note. *(S3, S4)*
- [x] **8. Production build** passes (`next build --webpack`). *(All stories)*
- [x] **9. Deploy to Vercel** with Root Directory `app`; live URL in README. *(All stories)*
- [x] **10. `lastFor` function** finds the newest entry with the same exercise name, ignoring case and spaces, with two
  tests. *(S5)*
- [x] **11. "Last time" box** under the Exercise field, updated after each save. *(S5)*
- [x] **12. Run tests and build** after tasks 10–11 and check S5 in the running app. *(S5)*
- [x] **13. Redeploy** so the live site has the Last time box. *(S5)*
- [x] **14. "Use these numbers" button** in the Last time box, from [usability test 1](../design/usability-test-1.md). *(S5)*

## Verification still open

- [ ] Exact 375-pixel layout check. *(S4)*
- [ ] Keyboard-only and screen-reader check. *(S4)*
- [ ] Storage failure and corrupt data checked in a real browser (logic is covered by tests). *(S3)*
- [x] Five-minute usability test: [design/usability-test-1.md](../design/usability-test-1.md). *(Lab 4 Part F)*
