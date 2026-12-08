# Lab 7: Team workflow

Team repository: https://github.com/williamxue06/lab07-wx

## Individual completion

My professor approved completing the remaining team work individually because my partner, Jude (`judebrennan`), had storage limitations. I created and merged both Part B branches and pull requests myself.

## Part A

### My review of my partner's pull request

[#1 Add a stats line: added this week, daily problems not solved](https://github.com/williamxue06/lab07-wx/pull/1), from `feature/jb-stats-line`.

I checked out the branch with `gh pr checkout 1`, tested it in the browser, and on Dec 8 submitted a review with two line comments on `index.html`. I then submitted a second review that approved the pull request.

- [Question, line 228](https://github.com/williamxue06/lab07-wx/pull/1#discussion_r4848019389): "Was there a reason you chose to count the last seven days instead of resetting the count at the beginning of each week?"
- [Suggestion, line 270](https://github.com/williamxue06/lab07-wx/pull/1#discussion_r4848022720): "I think it would look cleaner if the message about unsolved daily problems was hidden when the count is zero, since there are no daily problems left to solve."

Status: approved by me on Dec 8. Jude has not replied to either comment or pushed changes, so my suggestion is not applied. GitHub shows no merge conflicts. The pull request is open and not merged yet.

### My pull request

[#4 Add a dark mode toggle](https://github.com/williamxue06/lab07-wx/pull/4), from `feature/wx-dark-mode`. Status: open, not merged. It has not been reviewed, since Jude could not take part; GitHub does not let an author approve their own pull request. GitHub shows no merge conflicts.

### Part A requirements not completed

Because of the individual-work exception, these Part A steps were not completed and are left as they are:

- Jude did not review my pull request (#4): no line comments and no Approve or Request changes.
- Jude did not respond to my two comments on #1 or push a fix.
- Neither #1 nor #4 has been merged with Squash and merge.

## Part B: merge conflict

Both branches were created from the same version of `main`, and each changed the same `<h1>` title in `index.html` (originally "My Daily Problem Tracker").

| Pull request | Branch | New title | Order merged |
|---|---|---|---|
| [#3 Change h1 title to Campus Problem Tracker](https://github.com/williamxue06/lab07-wx/pull/3) | `feature/jb-title` | Campus Problem Tracker | First |
| [#2 Change h1 title to Student Problem Tracker](https://github.com/williamxue06/lab07-wx/pull/2) | `feature/wx-title` | Student Problem Tracker | Second, after resolving the conflict |

Neither pull request has reviews or comments.

### What happened

1. I merged #3 first, so `main` had "Campus Problem Tracker".
2. GitHub then marked #2 as conflicting, because both branches had changed the same line.
3. I merged the latest `main` into `feature/wx-title` locally. Git stopped with this conflict:

   ```
   <<<<<<< HEAD
       <h1>Student Problem Tracker</h1>
   =======
       <h1>Campus Problem Tracker</h1>
   >>>>>>> main
   ```

   The `HEAD` side is my branch's version (`feature/wx-title`). The other side is the incoming version from `main`, which came from #3.

### Resolution

I kept "Student Problem Tracker", removed the conflict markers, and committed the merge on `feature/wx-title`. After I pushed it, GitHub showed #2 as mergeable, and I merged it. The title on `main` is now "Student Problem Tracker".
