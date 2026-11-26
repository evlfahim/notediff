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

Exit codes:
- `0` = no changes / success
- `1` = changes detected (below the severity gate)
- `2` = error (usage / IO)
- `3` = severity gate failed (`--fail-on` threshold exceeded)

### Severity gate (CI)
Use `--fail-on <low|medium|high|critical>` with `diff` or `summary` to fail the build when the overall severity exceeds the threshold:
```sh
notediff diff old.md new.md --fail-on high   # exit 3 if severity is high/critical
```
Severity is computed from change volume and heading/code impact (low < medium < high < critical). The gate is checked before the diff/summary is printed, so CI logs stay clean.

## Status
Steps 1–8 complete (core engine, web UI, export, CLI). Step 9: severity gate added.
