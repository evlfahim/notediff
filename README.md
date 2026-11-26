# NoteDiff

Local-first side-by-side Markdown diff that explains structural changes in plain prose and exports clean reports.

## Layout
- `packages/core` — UI-agnostic diff engine (TypeScript)
- `apps/web` — Vite + React local web app

## Getting started
```sh
pnpm install
pnpm build
pnpm test
pnpm dev   # web app on http://localhost:5173
```

## Status
Step 1 (scaffold) complete: workspace, core package with smoke test, web app skeleton.
