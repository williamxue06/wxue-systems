# Lab 7: Team workflow

Team repository: https://github.com/williamxue06/lab07-wx

## Individual completion

My professor approved completing the remaining team exercise individually because of my partner's technical limitations. I created and merged both Part B branches and pull requests myself.

## Part A

- My partner's pull request: [#1 Add a stats line: added this week, daily problems not solved](https://github.com/williamxue06/lab07-wx/pull/1), from `feature/jb-stats-line`. Status: open, not merged, no reviews or comments yet.
- My pull request: [#4 Add a dark mode toggle](https://github.com/williamxue06/lab07-wx/pull/4), from `feature/wx-dark-mode`. Status: open, not merged, no reviews or comments yet.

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
