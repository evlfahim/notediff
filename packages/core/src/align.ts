import type { Block } from "./parser.js";

export type AlignmentKind = "equal" | "modified" | "added" | "removed";

export interface AlignmentEntry {
  kind: AlignmentKind;
  oldBlock?: Block;
  newBlock?: Block;
  /** Jaccard-style similarity in [0,1]; 1 for equal, 0 for added/removed */
  similarity: number;
}

export interface AlignmentResult {
  entries: AlignmentEntry[];
  added: number;
  removed: number;
  modified: number;
  equal: number;
}

const DEFAULT_THRESHOLD = 0.4;
const EQUAL_THRESHOLD = 0.999;

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export function jaccardSimilarity(a: string, b: string): number {
  const ta = new Set(tokenize(a));
  const tb = new Set(tokenize(b));
  if (ta.size === 0 && tb.size === 0) return 1;
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union === 0 ? 0 : inter / union;
}

export function blockSimilarity(a: Block, b: Block): number {
  let sim = jaccardSimilarity(a.text, b.text);
  if (a.type !== b.type) sim *= 0.5;
  else if (a.type === "heading" && a.level !== b.level) sim *= 0.8;
  return Math.min(1, sim);
}

export function alignBlocks(
  oldBlocks: Block[],
  newBlocks: Block[],
  threshold = DEFAULT_THRESHOLD
): AlignmentResult {
  const n = oldBlocks.length;
  const m = newBlocks.length;

  const sim: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      sim[i][j] = blockSimilarity(oldBlocks[i - 1], newBlocks[j - 1]);
    }
  }

  // LCS DP over pairs with similarity >= threshold
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (sim[i][j] >= threshold) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to find matched pairs
  const pairs: Array<[number, number]> = [];
  let i = n, j = m;
  while (i > 0 && j > 0) {
    if (sim[i][j] >= threshold && dp[i][j] === dp[i - 1][j - 1] + 1) {
      pairs.push([i - 1, j - 1]);
      i--; j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  pairs.reverse();

  const pairByOld = new Map(pairs.map(([a, b]) => [a, b]));

  const entries: AlignmentEntry[] = [];
  let oi = 0, ni = 0;
  for (const [a, b] of pairs) {
    // emit removed blocks before a
    while (oi < a) {
      entries.push({ kind: "removed", oldBlock: oldBlocks[oi], similarity: 0 });
      oi++;
    }
    // emit added blocks before b
    while (ni < b) {
      entries.push({ kind: "added", newBlock: newBlocks[ni], similarity: 0 });
      ni++;
    }
    const simVal = sim[a + 1][b + 1];
    const kind = simVal >= EQUAL_THRESHOLD ? "equal" : "modified";
    entries.push({ kind, oldBlock: oldBlocks[a], newBlock: newBlocks[b], similarity: simVal });
    oi = a + 1; ni = b + 1;
  }
  while (oi < n) {
    entries.push({ kind: "removed", oldBlock: oldBlocks[oi], similarity: 0 });
    oi++;
  }
  while (ni < m) {
    entries.push({ kind: "added", newBlock: newBlocks[ni], similarity: 0 });
    ni++;
  }

  const counts = { added: 0, removed: 0, modified: 0, equal: 0 };
  for (const e of entries) counts[e.kind]++;

  return { entries, ...counts };
}
