import { describe, it, expect } from "vitest";
import { parseMarkdown } from "../src/parser";

describe("parseMarkdown", () => {
  it("parses headings with levels", () => {
    const blocks = parseMarkdown("# Title\n\n## Sub\n\n### Deep");
    expect(blocks.map(b => b.type)).toEqual(["heading", "heading", "heading"]);
    expect(blocks[0].level).toBe(1);
    expect(blocks[0].text).toBe("Title");
    expect(blocks[1].level).toBe(2);
    expect(blocks[2].level).toBe(3);
  });

  it("parses paragraphs", () => {
    const blocks = parseMarkdown("Hello world\nspanning two lines\n\nSecond para");
    expect(blocks.map(b => b.type)).toEqual(["paragraph", "paragraph"]);
    expect(blocks[0].text).toBe("Hello world spanning two lines");
  });

  it("parses fenced code blocks with language", () => {
    const src = "```ts\nconst a = 1;\nconst b = 2;\n```\n\nafter";
    const blocks = parseMarkdown(src);
    expect(blocks[0].type).toBe("code");
    expect(blocks[0].language).toBe("ts");
    expect(blocks[0].text).toBe("const a = 1;\nconst b = 2;");
    expect(blocks[1].type).toBe("paragraph");
  });

  it("parses unordered and ordered lists", () => {
    const blocks = parseMarkdown("- one\n- two\n- three");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe("list");
    expect(blocks[0].text).toContain("one");
    expect(blocks[0].text).toContain("three");

    const ordered = parseMarkdown("1. first\n2. second");
    expect(ordered[0].type).toBe("list");
  });

  it("parses tables", () => {
    const src = "| Name | Age |\n| --- | --- |\n| Ann | 30 |\n| Bob | 40 |";
    const blocks = parseMarkdown(src);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe("table");
    expect(blocks[0].raw).toContain("Ann");
  });

  it("parses blockquotes", () => {
    const blocks = parseMarkdown("> quoted line\n> more quote");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].type).toBe("blockquote");
    expect(blocks[0].text).toBe("quoted line\nmore quote");
  });

  it("parses hr", () => {
    const blocks = parseMarkdown("above\n\n---\n\nbelow");
    expect(blocks.map(b => b.type)).toEqual(["paragraph", "hr", "paragraph"]);
  });

  it("tracks line numbers", () => {
    const src = "# H\n\npara\n\n- item";
    const blocks = parseMarkdown(src);
    expect(blocks[0].startLine).toBe(1);
    expect(blocks[1].startLine).toBe(3);
    expect(blocks[2].startLine).toBe(5);
  });

  it("generates stable ids", () => {
    const a = parseMarkdown("# H");
    const b = parseMarkdown("# H");
    expect(a[0].id).toBe(b[0].id);
  });

  it("handles empty input", () => {
    expect(parseMarkdown("")).toEqual([]);
    expect(parseMarkdown("\n\n  \n")).toEqual([]);
  });
});
