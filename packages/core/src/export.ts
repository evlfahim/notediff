import type { AlignmentEntry, AlignmentResult } from "./align.js";
import type { Block } from "./parser.js";
import { diffWords, type WordDiff } from "./worddiff.js";
import type { SummaryResult } from "./summary.js";

export interface ExportMeta {
  title?: string;
  oldLabel?: string;
  newLabel?: string;
  generatedAt?: string;
}

export interface ExportedChange {
  kind: "added" | "removed" | "modified";
  section: string;
  blockType: Block["type"];
  detail: string;
  similarity?: number;
  oldId?: string;
  newId?: string;
}

export interface ExportedEntry {
  kind: AlignmentEntry["kind"];
  similarity: number;
  oldId?: string;
  newId?: string;
  oldBlock?: { id: string; type: Block["type"]; startLine: number; endLine: number; text: string; raw: string };
  newBlock?: { id: string; type: Block["type"]; startLine: number; endLine: number; text: string; raw: string };
  wordDiff?: WordDiff;
}

export interface ReportData {
  version: string;
  meta: { title: string; oldLabel: string; newLabel: string; generatedAt: string };
  summary: SummaryResult;
  entries: ExportedEntry[];
  changes: ExportedChange[];
}

/** Stable id: content-based hash, independent of line numbers. */
export function stableId(block: Block): string {
  let h = 2166136261;
  const s = `${block.type}|${block.level ?? ""}|${block.text}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${block.type}-${(h >>> 0).toString(36)}`;
}

function blockSnapshot(b: Block) {
  return { id: stableId(b), type: b.type, startLine: b.startLine, endLine: b.endLine, text: b.text, raw: b.raw };
}

export function buildReport(
  oldSource: string,
  newSource: string,
  alignment: AlignmentResult,
  summary: SummaryResult,
  meta: ExportMeta = {}
): ReportData {
  const entries: ExportedEntry[] = alignment.entries.map((e) => {
    const out: ExportedEntry = { kind: e.kind, similarity: e.similarity };
    if (e.oldBlock) {
      out.oldId = stableId(e.oldBlock);
      out.oldBlock = blockSnapshot(e.oldBlock);
    }
    if (e.newBlock) {
      out.newId = stableId(e.newBlock);
      out.newBlock = blockSnapshot(e.newBlock);
    }
    if (e.kind === "modified" && e.oldBlock && e.newBlock) {
      out.wordDiff = diffWords(e.oldBlock.text, e.newBlock.text);
    }
    return out;
  });

  const changes: ExportedChange[] = summary.changes.map((c, i) => {
    // Find the matching entry by order: summary changes are in entry order
    const changeEntries = alignment.entries.filter((e) => e.kind !== "equal");
    const e = changeEntries[i];
    return {
      kind: c.kind,
      section: c.section,
      blockType: c.blockType,
      detail: c.detail,
      similarity: c.similarity,
      oldId: e?.oldBlock ? stableId(e.oldBlock) : undefined,
      newId: e?.newBlock ? stableId(e.newBlock) : undefined,
    };
  });

  return {
    version: "1",
    meta: {
      title: meta.title ?? "NoteDiff Report",
      oldLabel: meta.oldLabel ?? "Before",
      newLabel: meta.newLabel ?? "After",
      generatedAt: meta.generatedAt ?? new Date().toISOString(),
    },
    summary,
    entries,
    changes,
  };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function blockHtml(b: ExportedEntry["oldBlock"]): string {
  if (!b) return "";
  return `<div class="block"><div class="block-meta">${escapeHtml(b.type)} · lines ${b.startLine}–${b.endLine}</div><pre>${escapeHtml(b.raw)}</pre></div>`;
}

export function exportHtml(report: ReportData): string {
  const { meta, summary, entries, changes } = report;
  const rows = entries
    .map((e) => {
      const cls = e.kind;
      const oldSide = e.oldBlock ? blockHtml(e.oldBlock) : `<div class="empty">—</div>`;
      const newSide = e.newBlock ? blockHtml(e.newBlock) : `<div class="empty">—</div>`;
      return `<tr class="${cls}"><td class="side">${oldSide}</td><td class="side">${newSide}</td></tr>`;
    })
    .join("\n");

  const changeList = changes
    .map((c) => `<li class="${c.kind}"><strong>${escapeHtml(c.kind)}</strong> ${escapeHtml(c.detail)} <span class="section">(${escapeHtml(c.section)})</span></li>`)
    .join("\n");

  const prose = summary.prose.map((p) => `<p>${escapeHtml(p)}</p>`).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(meta.title)}</title>
<style>
  body { font-family: Georgia, serif; max-width: 1200px; margin: 0 auto; padding: 2rem; color: #1c1c1e; background: #faf9f7; }
  h1 { font-size: 1.6rem; } h2 { font-size: 1.2rem; border-bottom: 1px solid #ddd; padding-bottom: .3rem; }
  .badge { display: inline-block; padding: .2rem .6rem; border-radius: 999px; font-size: .8rem; font-weight: 600; background: #eee; }
  .badge.critical { background: #7f1d1d; color: #fff; } .badge.high { background: #b45309; color: #fff; }
  .badge.medium { background: #a16207; color: #fff; } .badge.low { background: #166534; color: #fff; }
  table { width: 100%; border-collapse: collapse; }
  td.side { width: 50%; vertical-align: top; border: 1px solid #e5e2dc; padding: .5rem; }
  tr.added td.side:last-child { background: #e8f7ee; } tr.removed td.side:first-child { background: #fdeaea; }
  tr.modified td { background: #fdf6e3; }
  .block-meta { font-size: .7rem; text-transform: uppercase; letter-spacing: .05em; color: #777; margin-bottom: .3rem; }
  pre { white-space: pre-wrap; font-family: ui-monospace, monospace; font-size: .82rem; margin: 0; }
  .empty { color: #bbb; text-align: center; padding: 1rem; }
  ul.changes { list-style: none; padding: 0; } li.added { border-left: 4px solid #16a34a; } li.removed { border-left: 4px solid #dc2626; } li.modified { border-left: 4px solid #d97706; }
  li { padding: .35rem .6rem; margin: .3rem 0; background: #fff; border-radius: 4px; }
  .section { color: #666; font-size: .85rem; }
  .meta { color: #666; font-size: .85rem; }
</style>
</head>
<body>
<h1>${escapeHtml(meta.title)}</h1>
<p class="meta">${escapeHtml(meta.oldLabel)} → ${escapeHtml(meta.newLabel)} · generated ${escapeHtml(meta.generatedAt)}</p>
<p><span class="badge ${summary.severity}">${escapeHtml(summary.severity)}</span> <strong>${escapeHtml(summary.headline)}</strong></p>
<h2>Summary</h2>
${prose}
<h2>Changes</h2>
<ul class="changes">
${changeList}
</ul>
<h2>Side by side</h2>
<table>
${rows}
</table>
</body>
</html>
`;
}

export function exportMarkdown(report: ReportData): string {
  const { meta, summary, entries, changes } = report;
  const lines: string[] = [];
  lines.push(`# ${meta.title}`);
  lines.push("");
  lines.push(`**${meta.oldLabel} → ${meta.newLabel}** · generated ${meta.generatedAt}`);
  lines.push("");
  lines.push(`**Severity: ${summary.severity}** — ${summary.headline}`);
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  for (const p of summary.prose) lines.push(p);
  lines.push("");
  lines.push("## Changes");
  lines.push("");
  if (changes.length === 0) lines.push("_No changes._");
  for (const c of changes) {
    const ids = [c.oldId && `old:${c.oldId}`, c.newId && `new:${c.newId}`].filter(Boolean).join(" ");
    lines.push(`- **${c.kind}** ${c.detail} — section: ${c.section}${ids ? ` (${ids})` : ""}`);
  }
  lines.push("");
  lines.push("## Side by side");
  lines.push("");
  for (const e of entries) {
    lines.push(`### ${e.kind.toUpperCase()} · similarity ${(e.similarity * 100).toFixed(0)}%`);
    if (e.oldId) lines.push(`- old id: \`${e.oldId}\``);
    if (e.newId) lines.push(`- new id: \`${e.newId}\``);
    if (e.oldBlock) lines.push(`\`\`\`\n${e.oldBlock.raw}\n\`\`\``);
    if (e.newBlock) lines.push(`\`\`\`\n${e.newBlock.raw}\n\`\`\``);
    lines.push("");
  }
  return lines.join("\n");
}

export function exportJson(report: ReportData): string {
  return JSON.stringify(report, null, 2);
}
