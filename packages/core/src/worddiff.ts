export type WordOp = "equal" | "added" | "removed";

export interface WordSegment {
  op: WordOp;
  text: string;
}

export interface WordDiff {
  segments: WordSegment[];
  addedWords: number;
  removedWords: number;
  changed: boolean;
}

export function tokenizeWords(text: string): string[] {
  return text.match(/\S+/g) ?? [];
}

/** Word-level diff between two strings via LCS on whitespace-delimited tokens. */
export function diffWords(oldText: string, newText: string): WordDiff {
  const a = tokenizeWords(oldText);
  const b = tokenizeWords(newText);
  const n = a.length, m = b.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const segments: WordSegment[] = [];
  let i = 0, j = 0;
  const push = (op: WordOp, text: string) => {
    const last = segments[segments.length - 1];
    if (last && last.op === op) last.text += " " + text;
    else segments.push({ op, text });
  };

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("equal", a[i]); i++; j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("removed", a[i]); i++;
    } else {
      push("added", b[j]); j++;
    }
  }
  while (i < n) { push("removed", a[i]); i++; }
  while (j < m) { push("added", b[j]); j++; }

  let addedWords = 0, removedWords = 0;
  for (const s of segments) {
    if (s.op === "added") addedWords += s.text.split(" ").length;
    if (s.op === "removed") removedWords += s.text.split(" ").length;
  }

  return { segments, addedWords, removedWords, changed: addedWords > 0 || removedWords > 0 };
}
