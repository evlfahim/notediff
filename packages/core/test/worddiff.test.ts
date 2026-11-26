import { describe, it, expect } from "vitest";
import { diffWords, tokenizeWords } from "../src/worddiff";

describe("tokenizeWords", () => {
  it("splits on whitespace", () => {
    expect(tokenizeWords("hello  world\nfoo")).toEqual(["hello", "world", "foo"]);
  });
  it("handles empty string", () => {
    expect(tokenizeWords("")).toEqual([]);
  });
});

describe("diffWords", () => {
  it("returns all equal for identical text", () => {
    const d = diffWords("the quick brown fox", "the quick brown fox");
    expect(d.changed).toBe(false);
    expect(d.addedWords).toBe(0);
    expect(d.removedWords).toBe(0);
    expect(d.segments.every((s) => s.op === "equal")).toBe(true);
  });

  it("detects added words", () => {
    const d = diffWords("the fox", "the quick brown fox");
    expect(d.changed).toBe(true);
    expect(d.addedWords).toBe(2);
    expect(d.removedWords).toBe(0);
  });

  it("detects removed words", () => {
    const d = diffWords("the quick brown fox", "the fox");
    expect(d.removedWords).toBe(2);
    expect(d.addedWords).toBe(0);
  });

  it("detects replacements", () => {
    const d = diffWords("the quick brown fox", "the slow brown fox");
    expect(d.addedWords).toBe(1);
    expect(d.removedWords).toBe(1);
  });

  it("handles empty old text", () => {
    const d = diffWords("", "a b c");
    expect(d.addedWords).toBe(3);
    expect(d.removedWords).toBe(0);
  });

  it("handles empty new text", () => {
    const d = diffWords("a b c", "");
    expect(d.removedWords).toBe(3);
    expect(d.addedWords).toBe(0);
  });

  it("segments reconstruct the new text when concatenating equal+added", () => {
    const d = diffWords("the quick brown fox", "the slow brown dog");
    const reconstructed = d.segments.filter((s) => s.op !== "removed").map((s) => s.text).join(" ");
    expect(reconstructed).toBe("the slow brown dog");
  });
});
