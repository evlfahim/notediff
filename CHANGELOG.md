# Changelog

## 0.1.0

Initial release.

### Core (`@notediff/core`)
- Semantic block parsing: headings, paragraphs, lists, code blocks, tables, blockquotes, hr
- LCS-based block alignment with modification detection and Jaccard-style similarity scoring
- Word-level diffs inside modified blocks
- Plain-English prose summary (added/removed/modified sections, counts, severity)
- Exports to HTML, Markdown, and JSON with stable content-based block IDs

### CLI (`notediff`)
- `diff` / `summary` / `export` commands
- `--format html|md|json`, `-o/--out`, `--fail-on <low|medium|high|critical>`
- CI-friendly exit codes: 0 (no changes), 1 (changes), 2 (error), 3 (severity gate failed)

### Web app
- Vite + React local-first side-by-side view
- Synchronized scrolling, block highlighting, word-level diffs, prose summary
- Built-in sample fixtures

### Obsidian plugin
- Command: "NoteDiff: Diff current note against a chosen previous version"
- Fuzzy picker for previous versions, report modal with "Save report as note", summary Notice
- Shares the headless core engine
