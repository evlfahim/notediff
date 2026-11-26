import { describe, it, expect } from "vitest";
import { readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { run, EXIT_OK, EXIT_CHANGES, EXIT_ERROR, parseArgs } from "../src/cli";

const here = dirname(fileURLToPath(import.meta.url));
const oldF = join(here, "fixtures", "old.md");
const newF = join(here, "fixtures", "new.md");
const sameF = join(here, "fixtures", "identical.md");

describe("parseArgs", () => {
  it("parses diff args", () => {
    const a = parseArgs(["diff", "a.md", "b.md"]);
    expect(a.command).toBe("diff");
    expect(a.oldFile).toBe("a.md");
    expect(a.newFile).toBe("b.md");
  });
  it("parses export args with format and out", () => {
    const a = parseArgs(["export", "a.md", "b.md", "--format", "html", "-o", "out.html"]);
    expect(a.format).toBe("html");
    expect(a.out).toBe("out.html");
  });
});

describe("run", () => {
  it("diff exits 1 when changes exist", () => {
    expect(run(["diff", oldF, newF])).toBe(EXIT_CHANGES);
  });
  it("diff exits 0 when identical", () => {
    expect(run(["diff", sameF, sameF])).toBe(EXIT_OK);
  });
  it("summary exits 1 when changes exist", () => {
    expect(run(["summary", oldF, newF])).toBe(EXIT_CHANGES);
  });
  it("export exits 0 and writes file", () => {
    const out = join(tmpdir(), `notediff-test-${process.pid}.json`);
    expect(run(["export", oldF, newF, "--format", "json", "-o", out])).toBe(EXIT_OK);
    const parsed = JSON.parse(readFileSync(out, "utf8"));
    expect(parsed.summary.added + parsed.summary.modified + parsed.summary.removed).toBeGreaterThan(0);
    expect(parsed.entries.length).toBeGreaterThan(0);
    unlinkSync(out);
  });
  it("unknown command exits 2", () => {
    expect(run(["bogus"])).toBe(EXIT_ERROR);
  });
  it("missing file exits 2", () => {
    expect(run(["diff", "nope.md", newF])).toBe(EXIT_ERROR);
  });
  it("export without format exits 2", () => {
    expect(run(["export", oldF, newF])).toBe(EXIT_ERROR);
  });
});
