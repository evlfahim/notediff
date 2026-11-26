import { diffWords } from "@notediff/core";
import type { Block } from "@notediff/core";

function renderInline(text: string) {
  const parts: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) parts.push(<strong key={key++}>{tok.slice(2, -2)}</strong>);
    else if (tok.startsWith("`")) parts.push(<code key={key++}>{tok.slice(1, -1)}</code>);
    else if (tok.startsWith("[")) {
      const mm = tok.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (mm) parts.push(<a key={key++} href={mm[2]} target="_blank" rel="noreferrer">{mm[1]}</a>);
      else parts.push(tok);
    } else if (tok.startsWith("*")) parts.push(<em key={key++}>{tok.slice(1, -1)}</em>);
    else parts.push(tok);
    last = m.index + tok.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function WordDiffText({ oldText, newText, side }: { oldText: string; newText: string; side: "old" | "new" }) {
  const diff = diffWords(oldText, newText);
  return (
    <>
      {diff.segments.map((s, i) => {
        if (side === "old") {
          if (s.op === "removed") return <del key={i} className="w-del">{s.text}</del>;
          if (s.op === "added") return null;
          return <span key={i}>{s.text} </span>;
        } else {
          if (s.op === "added") return <mark key={i} className="w-add">{s.text}</mark>;
          if (s.op === "removed") return null;
          return <span key={i}>{s.text} </span>;
        }
      })}
    </>
  );
}

export function BlockContent({
  block,
  side,
  counterpart,
}: {
  block: Block;
  side: "old" | "new";
  counterpart?: Block;
}) {
  const modified = counterpart && counterpart.text !== block.text;

  if (block.type === "code") {
    const body = block.raw.replace(/^(```|~~~)[^\n]*\n?/, "").replace(/(```|~~~)\s*$/, "");
    if (modified) {
      const diff = diffWords(counterpart!.text, block.text);
      return (
        <pre className="block-code"><code>
          {diff.segments.map((s, i) => {
            if (side === "old") {
              if (s.op === "removed") return <del key={i} className="w-del">{s.text}</del>;
              if (s.op === "added") return null;
              return <span key={i}>{s.text} </span>;
            }
            if (s.op === "added") return <mark key={i} className="w-add">{s.text}</mark>;
            if (s.op === "removed") return null;
            return <span key={i}>{s.text} </span>;
          })}
        </code></pre>
      );
    }
    return <pre className="block-code"><code>{body}</code></pre>;
  }
  if (block.type === "table") {
    const rows = block.raw.split("\n").filter((l) => l.trim());
    const isSep = (l: string) => /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(l) && l.includes("-");
    return (
      <table className="block-table">
        <tbody>
          {rows.map((row, i) => {
            if (isSep(row)) return null;
            const cells = row.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim());
            const Tag = i === 0 ? "th" : "td";
            return (
              <tr key={i}>
                {cells.map((c, j) => <Tag key={j}>{renderInline(c)}</Tag>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }
  if (block.type === "hr") return <hr />;
  if (block.type === "heading") {
    const Tag = `h${Math.min(6, block.level ?? 1)}` as "h1";
    return <Tag className="block-heading">{modified ? <WordDiffText oldText={counterpart!.text} newText={block.text} side={side} /> : renderInline(block.text)}</Tag>;
  }
  if (block.type === "blockquote") {
    return <blockquote className="block-quote">{modified ? <WordDiffText oldText={counterpart!.text} newText={block.text} side={side} /> : renderInline(block.text)}</blockquote>;
  }
  if (block.type === "list") {
    const items = block.text.split("\n").filter(Boolean);
    const ordered = /^\s*\d+[.)]/.test(block.raw.split("\n")[0] ?? "");
    const Tag = ordered ? "ol" : "ul";
    return <Tag className="block-list">{items.map((it, i) => <li key={i}>{renderInline(it)}</li>)}</Tag>;
  }
  if (modified) {
    return <p className="block-para"><WordDiffText oldText={counterpart!.text} newText={block.text} side={side} /></p>;
  }
  return <p className="block-para">{renderInline(block.text)}</p>;
}
