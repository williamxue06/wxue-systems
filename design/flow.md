# Process Flow: Log a Set

Flow for the most important stories, [S1 (log a set)](../specs/user-stories.md) and S5 (see last time), including the
error and empty states from S2 and S3.

```mermaid
flowchart TD
    A[Open workout log] --> B{Saved data readable?}
    B -->|No| D[Show recovery message; pause saving; preserve stored data]
    B -->|Yes| B2{Any saved entries?}
    B2 -->|No| C1[Empty state: Your first set starts here]
    B2 -->|Yes| C2[Show history, newest first]
    C1 --> E[Type exercise]
    C2 --> E
    E --> P{Logged this exercise before?}
    P -->|Yes| P1[Show Last time: date, weight x reps]
    P -->|No| P2[No Last time box]
    P1 --> W[Enter weight and reps]
    P2 --> W
    W --> F[Select Save set]
    F --> G{Inputs valid?}
    G -->|No| H[Show field errors; keep inputs]
    H --> W
    G -->|Yes| I[Create ID and timestamp; attempt local save]
    I --> J{Save succeeded?}
    J -->|No| K[Show storage error; keep inputs; no success message]
    K --> F
    J -->|Yes| L[Show confirmation; update history and Last time; clear reps]
    L --> W
    L --> M[Refresh or reopen same site]
    M --> B
```

Only one person is involved (the lifter), so there are no swimlanes. Each entry is one set. Version 1 has no login,
cloud synchronization, or separate session step. Recovery from unreadable data must not silently delete or replace it.
