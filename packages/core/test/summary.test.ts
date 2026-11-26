import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/parser";
import { alignBlocks } from "../src/align";
import { summarizeAlignment } from "../src/summary";

function summarize(oldText: string, newText: string) {
  const oldBlocks = parseMarkdown(oldText);
  const newBlocks = parseMarkdown(newText);
  return summarizeAlignment(alignBlocks(oldBlocks, newBlocks));
}

describe("summarizeAlignment", () => {
  it("reports no changes for identical docs", () => {
    const s = summarize("# Title\n\nHello world.\n", "# Title\n\nHello world.\n");
    expect(s.added).toBe(0);
    expect(s.removed).toBe(0);
    expect(s.modified).toBe(0);
    expect(s.severity).toBe("low");
    expect(s.headline).toBe("No changes detected");
    expect(s.prose[0]).toMatch(/identical/i);
  });

  it("counts added blocks", () => {
    const s = summarize("# Title\n\nOld paragraph.\n", "# Title\n\nOld paragraph.\n\nNew paragraph.\n");
    expect(s.added).toBe(1);
    expect(s.removed).toBe(0);
    expect(s.changes.some((c) => c.kind === "added")).toBe(true);
  });

  it("counts removed blocks", () => {
    const s = summarize("# Title\n\nKeep.\n\nRemove me.\n", "# Title\n\nKeep.\n");
    expect(s.removed).toBe(1);
    expect(s.changes.some((c) => c.kind === "removed")).toBe(true);
  });

  it("counts modified blocks and includes similarity", () => {
    const s = summarize("# Title\n\nThe quick brown fox jumps.\n", "# Title\n\nThe quick brown fox leaps over.\n");
    expect(s.modified).toBe(1);
    const mod = s.changes.find((c) => c.kind === "modified");
    expect(mod).toBeDefined();
    expect(mod!.similarity).toBeLessThan(1);
    expect(mod!.similarity).toBeGreaterThan(0);
  });

  it("assigns sections from nearest preceding heading", () => {
    const old = "# Intro\n\nIntro text.\n\n# Details\n\nOld detail text.\n";
    const next = "# Intro\n\nIntro text.\n\n# Details\n\nNew detail text.\n";
    const s = summarize(old, next);
    const mod = s.changes.find((c) => c.kind === "modified");
    expect(mod?.section).toBe("Details");
  });

  it("flags heading changes as high severity", () => {
    const s = summarize("# Old Title\n\nBody.\n", "# Brand New Title\n\nBody.\n");
    expect(s.severity).toBe("high");
    expect(s.prose.join(" ")).toMatch(/Heading structure changed/);
  });

  it("flags code changes as high severity", () => {
    const old = "# Doc\n\n```js\nconst a = 1;\n```\n";
    const next = "# Doc\n\n```js\nconst a = 2;\nconst b = 3;\n```\n";
    const s = summarize(old, next);
    expect(s.severity).toBe("high");
    expect(s.prose.join(" ")).toMatch(/Code content changed/);
  });

  it("uses critical severity for many removals", () => {
    const old = "# T\n\nA.\n\nB.\n\nC.\n\nD.\n";
    const next = "# T\n\nA.\n";
    const s = summarize(old, next);
    expect(s.removed).toBeGreaterThanOrEqual(3);
    expect(["high", "critical"]).toContain(s.severity);
  });

  it("produces a headline summarizing the changes", () => {
    const s = summarize("# T\n\nOld.\n", "# T\n\nNew.\n\nExtra.\n");
    expect(s.headline).toMatch(/added|modified/);
    expect(s.prose.length).toBeGreaterThan(0);
  });
});
