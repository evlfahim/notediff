export interface Fixture {
  name: string;
  oldText: string;
  newText: string;
}

export const FIXTURES: Fixture[] = [
  {
    name: "Release notes",
    oldText: `# Release Notes

## What's new

- Added dark mode
- Fixed crash on startup

## Known issues

- Sync is slow on large vaults

\`\`\`bash
notediff --version
\`\`\`
`,
    newText: `# Release Notes

## What's new

- Added dark mode
- Added export to HTML
- Fixed crash on startup

## Known issues

- Sync is slow on large vaults
- Sync may drop edits during offline mode

\`\`\`bash
notediff --version
notediff export --format html
\`\`\`
`,
  },
  {
    name: "Meeting notes",
    oldText: `# Team Sync

## Agenda

- Roadmap review
- Hiring update

## Decisions

We will ship v2 next month.

> Remember to update the docs.
`,
    newText: `# Team Sync

## Agenda

- Roadmap review
- Hiring update
- Budget review

## Decisions

We will ship v2 next quarter.

> Remember to update the docs.
> Also update the changelog.
`,
  },
  {
    name: "Architecture doc",
    oldText: `# Architecture

## Overview

The system is a single process.

## Storage

- SQLite
- Local files

| Layer | Tech |
| ----- | ---- |
| API   | Node |
| UI    | React |
`,
    newText: `# Architecture

## Overview

The system is split into services.

## Storage

- Postgres
- Local files

| Layer | Tech |
| ----- | ---- |
| API   | Go   |
| UI    | React |
`,
  },
];
