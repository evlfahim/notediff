import { describe, it, expect } from "vitest";
import { smokeTest, NOTEDIFF_VERSION } from "../src/index";

describe("core smoke test", () => {
  it("returns ok", () => {
    const r = smokeTest();
    expect(r.ok).toBe(true);
    expect(r.message).toContain(NOTEDIFF_VERSION);
  });
});
