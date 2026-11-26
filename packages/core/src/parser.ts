export type BlockType =
  | "heading"
  | "paragraph"
  | "list"
  | "code"
  | "table"
  | "blockquote"
  | "hr";

export interface Block {
  id: string;
  type: BlockType;
  /** 1-based line number where the block starts */
  startLine: number;
  /** 1-based line number where the block ends (inclusive) */
  endLine: number;
  /** Raw source text of the block */
  raw: string;
  /** Heading level (1-6) for headings */
  level?: number;
  /** Language for fenced code blocks */
  language?: string;
  /** Plain text content (heading text, list items, etc.) */
  text: string;
}

function hashId(type: BlockType, startLine: number, raw: string): string {
  // Stable-ish id: type + startLine + short hash of raw
  let h = 2166136261;
  const s = `${type}|${startLine}|${raw}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${type}-${startLine}-${(h >>> 0).toString(36)}`;
}

function isHr(line: string): boolean {
  return /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line);
}

function isHeading(line: string): boolean {
  return /^\s{0,3}#{1,6}\s+\S/.test(line) || /^\s{0,3}#{1,6}\s*$/.test(line);
}

function isFence(line: string): boolean {
  return /^\s{0,3}(```|~~~)/.test(line);
}

function isListItem(line: string): boolean {
  return /^\s{0,3}(?:[-*+]|\d+[.)])\s+\S/.test(line);
}

function isBlockquote(line: string): boolean {
  return /^\s{0,3}>\s?/.test(line);
}

function isTableRow(line: string): boolean {
  return /^\s*\|.*\|\s*$/.test(line) || (/^\s*\|?[^|\n]+\|[^|\n]+\|?\s*$/.test(line) && /\|/.test(line));
}

function isTableSeparator(line: string): boolean {
  return /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(line) && /-{3,}|-{1,}/.test(line) && line.includes("-");
}

function headingLevel(line: string): number {
  const m = line.match(/^\s{0,3}(#{1,6})/);
  return m ? m[1].length : 1;
}

function headingText(line: string): string {
  return line.replace(/^\s{0,3}#{1,6}\s*/, "").replace(/\s+#+\s*$/, "").trim();
}

function listText(lines: string[]): string {
  return lines
    .map((l) => l.replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/, "").trim())
    .filter(Boolean)
    .join("\n");
}

function blockquoteText(lines: string[]): string {
  return lines
    .map((l) => l.replace(/^\s{0,3}>\s?/, ""))
    .join("\n")
    .trim();
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;

  const push = (type: BlockType, start: number, end: number, raw: string, extra?: Partial<Block>) => {
    const block: Block = {
      id: hashId(type, start + 1, raw),
      type,
      startLine: start + 1,
      endLine: end + 1,
      raw,
      text: extra?.text ?? raw.trim(),
      ...extra,
    };
    blocks.push(block);
  };

  while (i < lines.length) {
    const line = lines[i];

    // Blank line
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }

    // Fenced code block
    if (isFence(line)) {
      const fence = line.match(/^\s{0,3}(```|~~~)/)![1];
      const start = i;
      const langMatch = line.match(/^\s{0,3}(?:```|~~~)\s*([\w-]+)?/);
      const language = langMatch?.[1];
      i++;
      while (i < lines.length && !/^\s{0,3}(```|~~~)\s*$/.test(lines[i])) i++;
      if (i < lines.length) i++; // skip closing fence
      const raw = lines.slice(start, i).join("\n");
      push("code", start, i - 1, raw, { language, text: lines.slice(start + 1, i - 1).join("\n") });
      continue;
    }

    // HR
    if (isHr(line)) {
      push("hr", i, i, line, { text: "" });
      i++;
      continue;
    }

    // Heading
    if (isHeading(line)) {
      push("heading", i, i, line, { level: headingLevel(line), text: headingText(line) });
      i++;
      continue;
    }

    // Table: line with pipes followed by separator line
    if (isTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const start = i;
      i += 2;
      while (i < lines.length && isTableRow(lines[i]) && !isTableSeparator(lines[i])) i++;
      const raw = lines.slice(start, i).join("\n");
      push("table", start, i - 1, raw, { text: raw });
      continue;
    }

    // Blockquote
    if (isBlockquote(line)) {
      const start = i;
      while (i < lines.length && isBlockquote(lines[i])) i++;
      const raw = lines.slice(start, i).join("\n");
      push("blockquote", start, i - 1, raw, { text: blockquoteText(lines.slice(start, i)) });
      continue;
    }

    // List
    if (isListItem(line)) {
      const start = i;
      while (i < lines.length && (isListItem(lines[i]) || /^\s+\S/.test(lines[i]))) {
        // stop at blank line followed by non-list
        if (/^\s*$/.test(lines[i])) {
          // peek: blank line inside list only continues if next line is a list item
          if (i + 1 < lines.length && isListItem(lines[i + 1])) {
            i++;
            continue;
          }
          break;
        }
        i++;
      }
      const raw = lines.slice(start, i).join("\n");
      push("list", start, i - 1, raw, { text: listText(lines.slice(start, i)) });
      continue;
    }

    // Paragraph: consume until blank line or a block-start line
    const start = i;
    while (i < lines.length) {
      const l = lines[i];
      if (/^\s*$/.test(l)) break;
      if (isFence(l) || isHr(l) || isHeading(l) || isBlockquote(l) || isListItem(l)) break;
      if (isTableRow(l) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break;
      i++;
    }
    const raw = lines.slice(start, i).join("\n");
    push("paragraph", start, i - 1, raw, { text: raw.replace(/\s+/g, " ").trim() });
  }

  return blocks;
}
