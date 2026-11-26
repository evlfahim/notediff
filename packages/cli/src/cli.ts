#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import {
  parseMarkdown,
  alignBlocks,
  summarizeAlignment,
  buildReport,
  exportHtml,
  exportMarkdown,
  exportJson,
  severityExceeds,
  isSeverity,
  NOTEDIFF_VERSION,
  type Severity,
} from "@notediff/core";

export const EXIT_OK = 0; // no changes (or successful export)
export const EXIT_CHANGES = 1; // changes detected
export const EXIT_ERROR = 2; // usage / IO error
export const EXIT_GATE = 3; // severity gate failed

const USAGE = `notediff — semantic Markdown diff

Usage:
  notediff diff <old.md> <new.md>      Show changes (exit 1 if any)
  notediff summary <old.md> <new.md>   Print prose summary (exit 1 if any)
  notediff export <old.md> <new.md> --format <html|md|json> [-o <out>]
                                       Export report (exit 0 on success)
  notediff --version
  notediff --help

Options:
  --fail-on <low|medium|high|critical>   Fail (exit 3) if severity exceeds this threshold

Exit codes:
  0 = no changes / success
  1 = changes detected (below gate threshold)
  2 = error (usage / IO)
  3 = severity gate failed (severity exceeds --fail-on threshold)
`;

interface Args {
  command: string;
  oldFile?: string;
  newFile?: string;
  format?: string;
  out?: string;
  failOn?: Severity;
  help: boolean;
  version: boolean;
}

export function parseArgs(argv: string[]): Args {
  const args: Args = { command: "", help: false, version: false };
  const rest = [...argv];
  const first = rest.shift();
  if (!first || first === "--help" || first === "-h") {
    args.help = true;
    return args;
  }
  if (first === "--version" || first === "-v") {
    args.version = true;
    return args;
  }
  args.command = first;
  const positional: string[] = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === "--format" || a === "-f") args.format = rest[++i];
    else if (a === "--out" || a === "-o") args.out = rest[++i];
    else if (a === "--fail-on") args.failOn = rest[++i] as Severity;
    else if (a === "--help" || a === "-h") args.help = true;
    else positional.push(a);
  }
  [args.oldFile, args.newFile] = positional;
  return args;
}

function readInput(path: string | undefined): string {
  if (!path) throw new Error("missing file argument");
  return readFileSync(path, "utf8");
}

function runDiff(oldText: string, newText: string) {
  const oldBlocks = parseMarkdown(oldText);
  const newBlocks = parseMarkdown(newText);
  const alignment = alignBlocks(oldBlocks, newBlocks);
  const summary = summarizeAlignment(alignment);
  return { alignment, summary };
}

function gateCheck(summary: { severity: Severity }, failOn: Severity | undefined): number | null {
  if (!failOn) return null;
  if (!isSeverity(failOn)) throw new Error(`invalid --fail-on severity "${failOn}" (expected low|medium|high|critical)`);
  if (severityExceeds(summary.severity, failOn)) {
    process.stderr.write(`notediff: severity "${summary.severity}" exceeds --fail-on "${failOn}"\n`);
    return EXIT_GATE;
  }
  return null;
}

function printDiff(oldText: string, newText: string, failOn?: Severity): number {
  const { alignment, summary } = runDiff(oldText, newText);
  const gate = gateCheck(summary, failOn);
  if (gate !== null) return gate;
  console.log(summary.headline);
  console.log(`Severity: ${summary.severity}`);
  console.log(
    `Blocks: ${summary.equal} equal, ${summary.modified} modified, ${summary.added} added, ${summary.removed} removed`
  );
  console.log("");
  for (const c of summary.changes) {
    console.log(`- [${c.kind}] ${c.detail} (${c.section})`);
  }
  return summary.added + summary.removed + summary.modified > 0 ? EXIT_CHANGES : EXIT_OK;
}

function printSummary(oldText: string, newText: string, failOn?: Severity): number {
  const { summary } = runDiff(oldText, newText);
  const gate = gateCheck(summary, failOn);
  if (gate !== null) return gate;
  for (const p of summary.prose) console.log(p);
  console.log("");
  console.log(`Severity: ${summary.severity}`);
  return summary.added + summary.removed + summary.modified > 0 ? EXIT_CHANGES : EXIT_OK;
}

function doExport(oldText: string, newText: string, format: string | undefined, out: string | undefined): number {
  const { alignment, summary } = runDiff(oldText, newText);
  const report = buildReport(oldText, newText, alignment, summary, {
    title: "NoteDiff Report",
  });
  let content: string;
  switch (format) {
    case "html":
      content = exportHtml(report);
      break;
    case "md":
    case "markdown":
      content = exportMarkdown(report);
      break;
    case "json":
      content = exportJson(report);
      break;
    default:
      throw new Error(`unknown format "${format ?? ""}" (expected html|md|json)`);
  }
  if (out) {
    writeFileSync(out, content, "utf8");
    console.error(`Wrote ${format} report to ${out}`);
  } else {
    process.stdout.write(content);
    if (!content.endsWith("\n")) process.stdout.write("\n");
  }
  return EXIT_OK;
}

export function run(argv: string[]): number {
  const args = parseArgs(argv);
  if (args.help) {
    process.stdout.write(USAGE);
    return EXIT_OK;
  }
  if (args.version) {
    console.log(NOTEDIFF_VERSION);
    return EXIT_OK;
  }
  try {
    if (args.command === "diff" || args.command === "summary") {
      const oldText = readInput(args.oldFile);
      const newText = readInput(args.newFile);
      return args.command === "diff" ? printDiff(oldText, newText, args.failOn) : printSummary(oldText, newText, args.failOn);
    }
    if (args.command === "export") {
      const oldText = readInput(args.oldFile);
      const newText = readInput(args.newFile);
      return doExport(oldText, newText, args.format, args.out);
    }
    process.stderr.write(`Unknown command "${args.command}"\n\n${USAGE}`);
    return EXIT_ERROR;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`notediff: ${msg}\n`);
    return EXIT_ERROR;
  }
}

// Run when executed directly
const invokedAsScript = process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href;
if (invokedAsScript) {
  process.exit(run(process.argv.slice(2)));
}
