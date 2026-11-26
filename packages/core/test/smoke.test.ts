import { describe, it, expect } from "vitest";
import { smokeTest, NOTEDIFF_VERSION } from "../src/index";

describe("core smoke test", () => {
  it("returns ok", () => {
    const r = smokeTest();
    expect(r.ok).toBe(true);
    expect(r.message).toContain(NOTEDIFF_VERSION);
  });
});

import { diffMarkdown, diffMarkdownReport } from "../src/index.js";

describe("diffMarkdown convenience API", () => {
  it("diffs two documents end to end", () => {
    const { alignment, summary } = diffMarkdown("# Title\n\nHello world\n", "# Title\n\nHello brave world\n");
    expect(alignment.entries.length).toBeGreaterThan(0);
    expect(summary.modified).toBeGreaterThanOrEqual(1);
  });

  it("builds a report", () => {
    const report = diffMarkdownReport("# A\n\nold\n", "# A\n\nnew\n", { title: "t" });
    expect(report.meta.title).toBe("t");
    expect(report.entries.length).toBeGreaterThan(0);
  });
});
