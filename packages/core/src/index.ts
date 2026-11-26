export const NOTEDIFF_VERSION = "0.1.0";

export interface SmokeResult {
  ok: boolean;
  message: string;
}

export function smokeTest(): SmokeResult {
  return { ok: true, message: `NoteDiff core v${NOTEDIFF_VERSION}` };
}

export * from "./parser.js";
export * from "./align.js";
export * from "./worddiff.js";
export * from "./summary.js";
export * from "./export.js";

import { parseMarkdown } from "./parser.js";
import { alignBlocks } from "./align.js";
import { summarizeAlignment } from "./summary.js";
import { buildReport } from "./export.js";
import type { AlignmentResult } from "./align.js";
import type { SummaryResult } from "./summary.js";
import type { ReportData, ExportMeta } from "./export.js";

export interface DiffResult {
  alignment: AlignmentResult;
  summary: SummaryResult;
}

/** One-call semantic diff: parse both documents, align blocks, summarize. */
export function diffMarkdown(oldSource: string, newSource: string, threshold?: number): DiffResult {
  const alignment = alignBlocks(parseMarkdown(oldSource), parseMarkdown(newSource), threshold);
  return { alignment, summary: summarizeAlignment(alignment) };
}

/** One-call report builder: diff + build export report. */
export function diffMarkdownReport(oldSource: string, newSource: string, meta?: ExportMeta, threshold?: number): ReportData {
  const { alignment, summary } = diffMarkdown(oldSource, newSource, threshold);
  return buildReport(oldSource, newSource, alignment, summary, meta);
}
