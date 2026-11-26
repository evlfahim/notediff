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

## Obsidian plugin
The plugin lives in `plugins/obsidian/` and imports `@notediff/core`.

```sh
pnpm --filter @notediff/obsidian-plugin build   # bundles main.js via esbuild
```

To install: copy `plugins/obsidian/main.js`, `manifest.json`, and `styles.css`
into your vault's `.obsidian/plugins/notediff/` folder and enable it in Settings → Community plugins.

Usage: open a note, run the command **NoteDiff: Diff current note against a chosen previous version**
(Command palette). A fuzzy picker lists vault notes; pick the previous version. The diff report
renders in a modal (with a "Save report as note" button) and a Notice shows the summary
(added/removed/modified counts and severity).
The plugin adds a command **NoteDiff: Diff current note against previous version**.
The skeleton reads a sibling `<note>.notediff-baseline.md` file as the previous version; wiring a real previous-version source is tracked in step 11.

## Core library
`@notediff/core` is a reusable, UI-agnostic library (`parseMarkdown`, `alignBlocks`, `summarizeAlignment`, `diffMarkdown`, `diffMarkdownReport`, `exportHtml/Markdown/Json`). Build with `pnpm --filter @notediff/core build`.

## Status
Steps 1–10 complete (core engine, web UI, export, CLI, severity gate, packaged core, Obsidian plugin). Step 11: plugin manifest/styles and the "diff current note against a chosen previous version" command.
