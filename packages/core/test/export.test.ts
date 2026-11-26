import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/parser";
import { alignBlocks } from "../src/align";
import { summarizeAlignment } from "../src/summary";
import { buildReport, exportHtml, exportMarkdown, exportJson, stableId } from "../src/export";

const OLD = `# Title\n\nSome intro text.\n\n- one\n- two\n`;
const NEW = `# Title\n\nSome intro text changed.\n\n- one\n- two\n- three\n`;

function makeReport() {
  const oldBlocks = parseMarkdown(OLD);
  const newBlocks = parseMarkdown(NEW);
  const alignment = alignBlocks(oldBlocks, newBlocks);
  const summary = summarizeAlignment(alignment);
  return buildReport(OLD, NEW, alignment, summary, { title: "Test Report", generatedAt: "2026-01-01T00:00:00.000Z" });
}

describe("stableId", () => {
  it("is stable across line-number shifts", () => {
    const a = parseMarkdown("# Hello\n\nworld\n")[0];
    const b = parseMarkdown("\n\n# Hello\n\nworld\n")[0];
    expect(stableId(a)).toBe(stableId(b));
  });
});

describe("buildReport", () => {
  it("includes entries with stable ids and word diffs for modified blocks", () => {
    const r = makeReport();
    expect(r.version).toBe("1");
    expect(r.meta.title).toBe("Test Report");
    const modified = r.entries.find((e) => e.kind === "modified");
    expect(modified).toBeDefined();
    expect(modified!.wordDiff).toBeDefined();
    expect(modified!.oldId).toBeTruthy();
    expect(modified!.newId).toBeTruthy();
  });

  it("maps changes with ids", () => {
    const r = makeReport();
    expect(r.changes.length).toBeGreaterThan(0);
    for (const c of r.changes) {
      expect(c.section).toBeTruthy();
      expect(c.detail).toBeTruthy();
    }
  });
});

describe("exportHtml", () => {
  it("produces a valid HTML document with content", () => {
    const html = exportHtml(makeReport());
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("Test Report");
    expect(html).toContain("Side by side");
    expect(html).toContain("<table>");
  });
});

describe("exportMarkdown", () => {
  it("produces markdown with ids and sections", () => {
    const md = exportMarkdown(makeReport());
    expect(md).toContain("# Test Report");
    expect(md).toContain("## Changes");
    expect(md).toContain("old id:");
  });
});

describe("exportJson", () => {
  it("round-trips through JSON.parse", () => {
    const r = makeReport();
    const parsed = JSON.parse(exportJson(r));
    expect(parsed.meta.title).toBe("Test Report");
    expect(parsed.summary.severity).toBeTruthy();
    expect(Array.isArray(parsed.entries)).toBe(true);
  });
});
