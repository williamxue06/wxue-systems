# Usability Test 1

## Setup

- **Date:** November 30, 2026
- **Tester:** roommate who had not seen the app before
- **Device:** not recorded
- **Task given:** log three sets of an exercise (exact wording not recorded)

## What happened

- **Where they hesitated:** no hesitation reported.
- **What they said:** that it was "easy and convenient." They also said it is hard to group the sets together because
  everything is just a list of different exercises, and lifters usually do certain exercises together on the same day,
  so it would be nice to be able to group them.
- **What they clicked or tapped that did nothing:** nothing reported.
- **Did they finish?** Yes. They filled in the sets and saved them without help.

## Top two changes

1. **Group exercises into plans (for example Chest Day).** From the tester's comment that sets are hard to group and
   that some exercises are always done together on the same day. This matches the optional workout days idea in
   [decision.md](decision.md). It needs a new kind of saved data, so it is planned for Sprint 2.
2. **One tap to reuse last time's numbers.** The tester typed the weight and reps for each set by hand, even when the
   numbers repeated. A "Use these numbers" button in the Last time box fills them in with one tap.

## Change made

- **Which change:** #2 (the smaller one, buildable now). The Last time box now has a **Use these numbers** button that fills in weight and reps from the
  newest matching set.
- **Commit:** "Add Use these numbers button after usability test 1"

## Limits of this test

One tester, a roommate, who was not asked to find a previous result, so the Last time box itself was not tested by
someone new. A future test should include "find what you lifted last time."
