# Lab 7 reflection

## Code review

My professor approved completing the remaining team work individually because my partner, Jude, had storage limitations, so Jude did not review my pull request ([#4](https://github.com/williamxue06/lab07-wx/pull/4)). No review caught anything in my code.

In my partner's pull request ([#1](https://github.com/williamxue06/lab07-wx/pull/1)), I tested the stats line and left two comments. First, I asked why "added this week" uses a rolling seven-day window instead of resetting at the start of each week, since a user might read "this week" as the calendar week. Second, I suggested hiding the unsolved daily problems message when the count is zero, because "0 daily problems not solved yet" adds nothing when there are none left. Neither point was a bug that blocked the feature, so after leaving the comments I approved the pull request. Jude has not responded to the comments yet.

## What would have to break for a test to fail?

Test: "S1: returns an error for each missing or invalid field (blank exercise, out-of-range weight, fractional reps)" in `app/src/lib/log.test.ts`.

It fails if `validate` stops flagging any one of those inputs: a blank exercise name, a weight below 0 or above 2000 or with more than two decimals, or reps that are missing, fractional, below 1 or above 1000. I proved this: when I removed the whole-number check on reps (`/^\d+$/`), the test failed with "expected [ 'exercise', 'weight' ] to have a length of 3 but got 2", because "1.5" reps were accepted. The same break made the GitHub Actions check on pull request #1 go red (see `check-red.png`), and restoring it turned the check green again (`check-green.png`).

## Technical debt

some files are written as long one-line expressions, for example `app/src/lib/log.ts`, `app/src/lib/log.test.ts` and `app/src/app/globals.css`. They work and are tested, but they are hard to read, review line by line, and diff. This is accidental debt: it was not a deliberate trade-off to ship faster, it came from how the code was first generated. I would pay it down the next time I change one of those files, by reformatting it in its own pull request first so the real change is easy to review.
