export const NOTEDIFF_VERSION = "0.1.0";

export interface SmokeResult {
  ok: boolean;
  message: string;
}

export function smokeTest(): SmokeResult {
  return { ok: true, message: `NoteDiff core v${NOTEDIFF_VERSION}` };
}

export * from "./parser";
export * from "./align";
export * from "./worddiff";
export * from "./summary";
export * from "./export";
