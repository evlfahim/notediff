import type { AlignmentEntry, AlignmentResult } from "./align.js";
import type { Block } from "./parser.js";

export type Severity = "low" | "medium" | "high" | "critical";

export interface SectionChange {
  /** Heading text (or fallback label) for the section containing the change */
  section: string;
  kind: "added" | "removed" | "modified";
  blockType: Block["type"];
  /** Short human-readable description */
  detail: string;
  similarity?: number;
}

export interface SummaryResult {
  totalBlocks: number;
  added: number;
  removed: number;
  modified: number;
  equal: number;
  /** Prose paragraphs describing the changes */
  prose: string[];
  /** Per-change section entries */
  changes: SectionChange[];
  /** Overall severity based on change volume and heading/code impact */
  severity: Severity;
  /** One-line headline */
  headline: string;
}

function blockLabel(b: Block): string {
  switch (b.type) {
    case "heading":
      return `heading "${b.text}"`;
    case "code":
      return `code block${b.language ? ` (${b.language})` : ""}`;
    case "table":
      return "table";
    case "list":
      return "list";
    case "blockquote":
      return "blockquote";
    case "hr":
      return "horizontal rule";
    default:
      return "paragraph";
  }
}

function sectionFor(entries: AlignmentEntry[], index: number): string {
  // Walk backwards to find the nearest heading block (old or new)
  for (let i = index; i >= 0; i--) {
    const e = entries[i];
    const b = e.newBlock ?? e.oldBlock;
    if (b && b.type === "heading") return b.text;
  }
  return "(top level)";
}

function severityFor(
  added: number,
  removed: number,
  modified: number,
  headingChanges: number,
  codeChanges: number
): Severity {
  const total = added + removed + modified;
  if (total === 0) return "low";
  if (headingChanges > 0 || codeChanges > 0) {
    if (removed >= 3 || total >= 8) return "critical";
    return "high";
  }
  if (removed >= 3 || total >= 8) return "high";
  if (total >= 3 || removed >= 1) return "medium";
  return "low";
}

export function summarizeAlignment(result: AlignmentResult): SummaryResult {
  const { entries, added, removed, modified, equal } = result;

  const changes: SectionChange[] = [];
  let headingChanges = 0;
  let codeChanges = 0;

  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.kind === "equal") continue;
    const section = sectionFor(entries, i);
    if (e.kind === "added" && e.newBlock) {
      if (e.newBlock.type === "heading") headingChanges++;
      if (e.newBlock.type === "code") codeChanges++;
      changes.push({
        section,
        kind: "added",
        blockType: e.newBlock.type,
        detail: `Added ${blockLabel(e.newBlock)}`,
      });
    } else if (e.kind === "removed" && e.oldBlock) {
      if (e.oldBlock.type === "heading") headingChanges++;
      if (e.oldBlock.type === "code") codeChanges++;
      changes.push({
        section,
        kind: "removed",
        blockType: e.oldBlock.type,
        detail: `Removed ${blockLabel(e.oldBlock)}`,
      });
    } else if (e.kind === "modified" && e.oldBlock && e.newBlock) {
      if (e.newBlock.type === "heading" || e.oldBlock.type === "heading") headingChanges++;
      if (e.newBlock.type === "code" || e.oldBlock.type === "code") codeChanges++;
      changes.push({
        section,
        kind: "modified",
        blockType: e.newBlock.type,
        detail: `Modified ${blockLabel(e.newBlock)} (similarity ${(e.similarity * 100).toFixed(0)}%)`,
        similarity: e.similarity,
      });
    }
  }

  const totalBlocks = added + removed + modified + equal;
  const changeCount = added + removed + modified;
  const severity = severityFor(added, removed, modified, headingChanges, codeChanges);

  const parts: string[] = [];
  if (added) parts.push(`${added} block${added === 1 ? "" : "s"} added`);
  if (removed) parts.push(`${removed} removed`);
  if (modified) parts.push(`${modified} modified`);
  const headline =
    changeCount === 0
      ? "No changes detected"
      : `${parts.join(", ")} across ${totalBlocks} block${totalBlocks === 1 ? "" : "s"}`;

  const prose: string[] = [];
  if (changeCount === 0) {
    prose.push("The two documents are identical — no blocks were added, removed, or modified.");
  } else {
    prose.push(headline + ".");
    if (added) prose.push(`${added} block${added === 1 ? "" : "s"} were added to the document.`);
    if (removed) prose.push(`${removed} block${removed === 1 ? "" : "s"} were removed from the document.`);
    if (modified) prose.push(`${modified} block${modified === 1 ? "" : "s"} were modified.`);
    if (headingChanges > 0) prose.push(`Heading structure changed (${headingChanges} heading-related change${headingChanges === 1 ? "" : "s"}).`);
    if (codeChanges > 0) prose.push(`Code content changed (${codeChanges} code block${codeChanges === 1 ? "" : "s"}).`);
    prose.push(`Overall severity: ${severity}.`);
  }

  return { totalBlocks, added, removed, modified, equal, prose, changes, severity, headline };
}

export const SEVERITY_ORDER: Severity[] = ["low", "medium", "high", "critical"];

export function severityRank(s: Severity): number {
  return SEVERITY_ORDER.indexOf(s);
}

/** True when `severity` is worse than (exceeds) `max`. */
export function severityExceeds(severity: Severity, max: Severity): boolean {
  return severityRank(severity) > severityRank(max);
}

export function isSeverity(s: string): s is Severity {
  return (SEVERITY_ORDER as string[]).includes(s);
}
