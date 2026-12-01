# Repbook architecture

## Current system

This diagram reflects the source code. The browser talks to Vercel to load the app. After it loads, saving and reading workout entries uses browser storage; the current app does not send workout data to a server or database.

```mermaid
flowchart LR
    Browser["Browser: Repbook page and React state"]
    Storage["Browser localStorage: workout entries"]
    Vercel["Vercel: Next.js page and app files"]

    Browser -->|"GET page and app files"| Vercel
    Vercel -->|"HTML, JavaScript, CSS"| Browser
    Browser -->|"read and write gym-workout-log:v1"| Storage
    Storage -->|"saved entries"| Browser
```

### DevTools check

On December 1, 2026, the Network tab showed 23 total requests, 7.9 MB transferred, and a 1.08 second load. The Repbook document, stylesheet, and JavaScript files came from `repbook-workout-log.vercel.app`; the document returned `304` and the app assets returned `200` (cached). Other visible requests were injected by browser extensions, not by Repbook. No Repbook API or database request appeared, which matches the diagram: workout data stays in browser localStorage.

## Planned system after adding Supabase in Lab 6

This is a planned design, not a description of code that exists today. Supabase would hold the workout history so it can be retrieved beyond one browser. The browser would use the Supabase client with a public, restricted key and database row-level security; secret service-role keys must stay on a trusted server and must not be put in browser code.

```mermaid
flowchart LR
    Browser["Browser: Repbook page"]
    Vercel["Vercel: Next.js app"]
    Supabase["Supabase: API and Postgres database"]

    Browser -->|"GET page and app files"| Vercel
    Vercel -->|"HTML, JavaScript, CSS"| Browser
    Browser -->|"authenticated read or save request"| Supabase
    Supabase -->|"workout entries or save result"| Browser
```

Before submitting, compare the current-system diagram with the deployed app's Network tab. Update it if your observed requests show additional services or a different route.
