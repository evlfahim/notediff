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
