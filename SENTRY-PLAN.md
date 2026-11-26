# NoteDiff

> A local-first side-by-side Markdown diff that explains structural changes in plain prose and exports clean reports, instead of dumping noisy line-level git diffs.

Task: NoteDiff: side-by-side markdown diff with a semantic change summary and export; better than git diff by explaining what changed in prose. #productivity #obsidian #web _(idea from Jarvis)_

## Why it is better than what exists
- git diff
- nono/mddiff
- EdgarOrtegaRamirez/markdowndiff

## Features
- Semantic block parsing (headings, paragraphs, lists, code blocks, tables, blockquotes, hr)
- LCS-based block alignment with modification detection and similarity scoring
- Word-level diffs inside modified blocks
- Side-by-side view with synchronized scrolling and block highlighting
- Plain-English prose summary of what changed (added/removed/modified sections, counts, severity)
- Export to HTML, Markdown, and JSON with stable block IDs
- CLI wrapper for diff/summary/export with CI-friendly exit codes
- Local-first web app and Obsidian plugin wrapper sharing one core

## Stack
TypeScript/Node core library + Vite/React local web app (no paid services); core kept UI-agnostic

## Becoming a plugin
Obsidian plugin (TypeScript) that imports the same core package; UI reads/writes notes via the Obsidian API while the diff engine stays headless

## Steps
- [x] 1. Scaffold a pnpm workspace with packages/core (NoteDiff engine) and apps/web (Vite+React), add vitest, and run a smoke test
- [x] 2. Implement semantic block parsing for headings, paragraphs, lists, code blocks, tables, blockquotes, and hr, with unit tests
- [x] 3. Implement LCS block alignment, modification detection, and Jaccard-style similarity scoring, with unit tests
- [x] 4. Implement word-level diffs inside modified blocks, with unit tests
- [x] 5. Implement the prose summary generator (added/removed/modified sections, counts, severity), with unit tests
- [ ] 6. Build the side-by-side web UI with synchronized scrolling and block highlighting; verify manually on sample fixtures
- [ ] 7. Add export to HTML, Markdown, and JSON with stable block IDs; verify output with tests
- [ ] 8. Add a CLI wrapper (diff/summary/export) with CI-friendly exit codes; test on fixture pairs
- [ ] 9. Add a breaking-change/severity gate for CI-style use and document exit codes
- [ ] 10. Package the core as a reusable library and add an Obsidian plugin skeleton that imports it
- [ ] 11. Add the Obsidian plugin manifest, styles, and a command to diff the current note against a chosen previous version; verify manually
- [ ] 12. Write the README with how to run the web app and CLI, how to export reports, and how to package/install the Obsidian plugin
