# NoteDiff

Local-first side-by-side Markdown diff that explains structural changes in plain prose and exports clean reports.

## Layout
- `packages/core` — UI-agnostic diff engine (TypeScript)
- `packages/cli` — `notediff` CLI (diff / summary / export)
- `apps/web` — Vite + React local web app

## Getting started
```sh
pnpm install
pnpm build
pnpm test
pnpm dev   # web app on http://localhost:5173
```

## CLI
```sh
notediff diff old.md new.md                 # changes + exit code
notediff summary old.md new.md              # prose summary + exit code
notediff export old.md new.md --format html -o report.html
notediff export old.md new.md --format md   -o report.md
notediff export old.md new.md --format json -o report.json
```
Run via `pnpm --filter @notediff/cli exec notediff ...` or after `pnpm build`, `node packages/cli/dist/cli.js ...`.

Exit codes: `0` = no changes / success, `1` = changes detected, `2` = error (usage/IO).

## Status
Steps 1–7 complete (core engine, web UI, export). Step 8: CLI wrapper added.
