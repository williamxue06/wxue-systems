# Design Decision: Main Screen

## Options compared

| Mockup | Idea | Assumes |
|---|---|---|
| [A: "Last time" form](mockups/mockup-a-last-time.html) | One screen. The previous result for the exercise appears beside the weight and reps inputs, with +/− steppers. | The lifter knows the exercise and wants to match or beat last time. |
| [B: Exercise list first](mockups/mockup-b-exercise-list.html) | Pick an exercise from a list showing each one's last result, then log in a slide-up sheet. | The lifter repeats the same exercises every week. |
| [C: Today's session](mockups/mockup-c-today-session.html) | A running log of today's workout grouped by exercise, with "Repeat last set." History on a separate tab. | The lifter thinks in whole sessions and often repeats the same numbers. |

## Choice: Mockup A for version 1

All three interviewees forgot previous weights or reps mid-workout, and [Participant 1](../discovery/interview-1.md)
asked for previous numbers beside the new entry fields. Mockup A answers that directly on the same screen, without
scrolling through history. It is also the smallest change to the existing app: it keeps the current single-page form and
data model (one entry per set) and adds the "last time" display, which is FR-4 in the
[requirements](../discovery/requirements.md).

B and C depend on assumptions the interviews did not confirm (a fixed weekly routine; thinking in whole sessions), and C
would need a new workout-session object in storage.

## Check against Nielsen's heuristics

**#6 Recognition rather than recall.** The core problem is that lifters have to remember last time's numbers. Mockup A
shows "Last time: 15 lb × 12" next to the inputs, so the user recognizes the number instead of recalling it. The current
app only partly meets this, because the user must find the right entry in the history list.

**#7 Flexibility and efficiency of use.** The +/− steppers let a lifter adjust the previous weight or reps in one or two
taps between sets, which supports [Participant 3](../discovery/interview-3.md)'s goal of logging in about ten seconds.
Typing still works for bigger changes. A weakness: there is no shortcut for logging an identical set; mockup C's
"Repeat last set" would be a faster accelerator and could be added later.

**Build note (Nov 30):** the first build of this design adds the "Last time" box only. The +/− steppers are deferred to
keep the change small, so heuristic #7 is only partly met until they are added.

## Idea for later: optional workout days

The student's idea, in their words:

> "i think of like doing days like a chest day or smth and for different days u have different sets saved like that for
> different body parts i think that could be an option u could have too but it isnt required fot the uder"

Saved days (for example Chest Day or Leg Day, each holding a list of exercises) would combine mockup B's exercise list
with mockup C's session view. It must stay optional so a lifter can still log a single set with no setup (NFR-1). It
relates to the "repeat-session shortcuts" already listed as a deferred feature in the requirements.

It is not in version 1 because it adds a new kind of stored data (a named day with its exercises), plus screens to
create, edit, and start a day. That fits better with the data modeling in Lab 6 and Sprint 2.
