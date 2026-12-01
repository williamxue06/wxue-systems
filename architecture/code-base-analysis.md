# Repbook code base analysis

Repbook is a small workout log built with Next.js, React, and TypeScript. The person using it enters a set in the browser; the app keeps the saved workout history in that browser's local storage.

## Directories

| Directory | Purpose |
|---|---|
| `app/` | The Next.js application, its dependencies, and its configuration. |
| `app/src/app/` | The page and layout shown by the website, plus its styles. |
| `app/src/lib/` | Shared workout-log data types, validation, reading, and saving functions. |

Next.js also creates `app/.next/` while building or running the app. It contains generated output and cache files, not the source code to edit.

## Where files run

| File or group | Runs where | Purpose |
|---|---|---|
| `app/src/app/page.tsx` | Browser, after Next.js sends the page | The interactive workout log. The `"use client"` line means React state, event handlers, and browser storage are used here. |
| `app/src/app/globals.css` | Browser | Styles the page. |
| `app/src/app/layout.tsx` | Next.js server for the initial page, with its output used by the browser | Sets the page title and description and wraps the page in the HTML document structure. |
| `app/src/lib/log.ts` | Browser when imported by `page.tsx` | Validates workout inputs, reads saved entries, and writes them to browser storage. |
| `app/src/lib/log.test.ts` | Development/test environment | Checks the workout data helpers; it is not part of the live page. |
| `app/package.json`, `app/pnpm-lock.yaml` | Build and development tools | List the app's packages and exact installed package versions. |
| `app/tsconfig.json`, `app/postcss.config.mjs`, `app/next-env.d.ts` | Build and development tools | Configure TypeScript, CSS processing, and Next.js types. |
| `app/AGENTS.md` | Read by coding agents | Gives instructions for working with this Next.js app. |

The interactive page may be prepared on the server as HTML, but its workout actions happen in the browser. There is no app API route or database in this version.

## Approximate source line count

The authored files under `app/src/` contain **78 lines**: `page.tsx` 36, `layout.tsx` 4, `globals.css` 2, `lib/log.ts` 23, and `lib/log.test.ts` 13. This count excludes generated `.next/` output, dependencies, and the package lockfile. The source files are compactly formatted, so line count is only a rough size measure.
