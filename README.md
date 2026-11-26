# NoteDiff

Local-first side-by-side Markdown diff that explains structural changes in plain prose and exports clean reports — instead of dumping noisy line-level git diffs.

## Layout
- `packages/core` — UI-agnostic diff engine (`@notediff/core`): semantic block parsing, LCS alignment, word-level diffs, prose summary, exporters
- `packages/cli` — `notediff` CLI (diff / summary / export)
- `apps/web` — Vite + React local web app
- `plugins/obsidian` — Obsidian plugin wrapping the core engine

## Getting started
Requires Node >= 20 and pnpm 9.

```sh
pnpm install
pnpm build      # builds core, cli, web, plugin
pnpm test       # runs all unit tests
pnpm dev        # web app on http://localhost:5173
```

## Web app
```sh
pnpm dev                 # dev server (Vite)
pnpm --filter @notediff/web build   # production build into apps/web/dist
pnpm --filter @notediff/web preview # serve the production build
```
Paste two Markdown documents (or load the built-in sample fixtures) to see the side-by-side view with synchronized scrolling, block highlighting, word-level diffs, and the plain-English summary. Everything runs locally in the browser; no network calls.

## CLI
```sh
notediff diff old.md new.md                 # changes + exit code
notediff summary old.md new.md              # prose summary + exit code
notediff export old.md new.md --format html -o report.html
notediff export old.md new.md --format md   -o report.md
notediff export old.md new.md --format json -o report.json
```
Run via `pnpm --filter @notediff/cli exec notediff ...` or after `pnpm build`, `node packages/cli/dist/cli.js ...`.

Useful flags:
- `--format html|md|json` — export format (required for `export`)
- `-o, --out <file>` — output file (defaults to stdout for `export`)
- `--fail-on <low|medium|high|critical>` — severity gate for `diff`/`summary`
- `--version`, `--help`

### Exit codes
- `0` = no changes / success
- `1` = changes detected (below the severity gate)
- `2` = error (usage / IO)
- `3` = severity gate failed (overall severity exceeds `--fail-on`)

### Severity gate (CI)
```sh
notediff diff old.md new.md --fail-on high   # exit 3 if severity is high/critical
```
Severity is computed from change volume and heading/code impact (low < medium < high < critical). The gate is checked before the diff/summary is printed, so CI logs stay clean.

## Exporting reports
`notediff export` (or `diffMarkdownReport` from the core library) produces a report with stable block IDs:
- **HTML** — self-contained side-by-side report with summary, block table, and word-level diffs
- **Markdown** — human-readable report (summary + per-block changes)
- **JSON** — machine-readable report (blocks, alignment, summary, severity) for tooling

```sh
notediff export old.md new.md --format json -o report.json
```

## Core library
`@notediff/core` is a reusable, UI-agnostic library:
```ts
import { diffMarkdown, diffMarkdownReport, exportHtml, exportMarkdown, exportJson } from "@notediff/core";

const result = diffMarkdown(oldSource, newSource);          // DiffResult
const report = diffMarkdownReport(oldSource, newSource);    // ReportData
const html = exportHtml(report);
```
Build with `pnpm --filter @notediff/core build`.

## Obsidian plugin
The plugin lives in `plugins/obsidian/` and imports `@notediff/core`.

### Build
```sh
pnpm --filter @notediff/obsidian-plugin build   # bundles main.js via esbuild
```

### Install
1. Build the plugin (above).
2. Copy `plugins/obsidian/main.js`, `plugins/obsidian/manifest.json`, and `plugins/obsidian/styles.css` into your vault's `.obsidian/plugins/notediff/` folder.
3. Enable **NoteDiff** in Settings → Community plugins.

### Usage
Open a note and run the command **NoteDiff: Diff current note against a chosen previous version** (Command palette). A fuzzy picker lists vault notes (excluding the current one); pick the previous version. The diff report renders in a modal (with a "Save report as note" button) and a Notice shows the summary (added/removed/modified counts and severity).

## Status
Steps 1–12 complete: core engine, web UI, export, CLI, severity gate, packaged core, Obsidian plugin.
