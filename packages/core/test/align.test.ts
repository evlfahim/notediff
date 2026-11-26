import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/parser";
import { alignBlocks, jaccardSimilarity, blockSimilarity } from "../src/align";

describe("jaccardSimilarity", () => {
  it("returns 1 for identical text", () => {
    expect(jaccardSimilarity("hello world", "hello world")).toBe(1);
  });
  it("returns 0 for disjoint text", () => {
    expect(jaccardSimilarity("alpha beta", "gamma delta")).toBe(0);
  });
  it("returns partial similarity", () => {
    const s = jaccardSimilarity("the quick brown fox", "the quick red fox");
    expect(s).toBeGreaterThan(0.5);
    expect(s).toBeLessThan(1);
  });
  it("returns 1 for two empty strings", () => {
    expect(jaccardSimilarity("", "")).toBe(1);
  });
});

describe("blockSimilarity", () => {
  it("penalizes type mismatch", () => {
    const blocks = parseMarkdown("# Title\n\nSome paragraph text here");
    const h = blocks[0];
    const p = blocks[1];
    // same tokens, different types
    const sim = blockSimilarity(h, { ...p, text: h.text });
    expect(sim).toBeLessThan(jaccardSimilarity(h.text, h.text));
  });
});

describe("alignBlocks", () => {
  it("marks identical docs as all equal", () => {
    const src = "# Title\n\nSome paragraph.\n\n- a\n- b\n";
    const blocks = parseMarkdown(src);
    const result = alignBlocks(blocks, blocks);
    expect(result.equal).toBe(blocks.length);
    expect(result.added).toBe(0);
    expect(result.removed).toBe(0);
    expect(result.modified).toBe(0);
  });

  it("detects added blocks", () => {
    const oldB = parseMarkdown("# Title\n\nFirst paragraph.");
    const newB = parseMarkdown("# Title\n\nFirst paragraph.\n\nSecond paragraph added.");
    const result = alignBlocks(oldB, newB);
    expect(result.added).toBe(1);
    expect(result.removed).toBe(0);
  });

  it("detects removed blocks", () => {
    const oldB = parseMarkdown("# Title\n\nFirst paragraph.\n\nSecond paragraph.");
    const newB = parseMarkdown("# Title\n\nFirst paragraph.");
    const result = alignBlocks(oldB, newB);
    expect(result.removed).toBe(1);
    expect(result.added).toBe(0);
  });

  it("detects modified blocks", () => {
    const oldB = parseMarkdown("# Title\n\nThe quick brown fox jumps over the lazy dog.");
    const newB = parseMarkdown("# Title\n\nThe quick brown fox jumps over the lazy cat.");
    const result = alignBlocks(oldB, newB);
    expect(result.modified).toBe(1);
    expect(result.equal).toBe(1);
  });

  it("detects reordered blocks", () => {
    const oldB = parseMarkdown("# A\n\nParagraph one.\n\nParagraph two.");
    const newB = parseMarkdown("# A\n\nParagraph two.\n\nParagraph one.");
    const result = alignBlocks(oldB, newB);
    // LCS alignment treats reordering as remove+add; counts must be consistent
    expect(result.added + result.removed).toBe(2);
    expect(result.equal).toBe(2);
  });

  it("handles empty inputs", () => {
    const result = alignBlocks([], []);
    expect(result.entries).toHaveLength(0);
    expect(result.added).toBe(0);
  });
});
