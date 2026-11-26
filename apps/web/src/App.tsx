import { useEffect, useMemo, useRef, useState } from "react";
import { parseMarkdown, alignBlocks, summarizeAlignment } from "@notediff/core";
import type { AlignmentEntry } from "@notediff/core";
import { FIXTURES } from "./fixtures/samples";
import { BlockContent } from "./components/BlockView";

interface Row {
  key: string;
  oldBlock?: AlignmentEntry["oldBlock"];
  newBlock?: AlignmentEntry["newBlock"];
  kind: AlignmentEntry["kind"];
  similarity: number;
}

export default function App() {
  const [fixtureIdx, setFixtureIdx] = useState(0);
  const [oldText, setOldText] = useState(FIXTURES[0].oldText);
  const [newText, setNewText] = useState(FIXTURES[0].newText);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const oldRef = useRef<HTMLDivElement>(null);
  const newRef = useRef<HTMLDivElement>(null);
  const syncing = useRef(false);

  const oldBlocks = useMemo(() => parseMarkdown(oldText), [oldText]);
  const newBlocks = useMemo(() => parseMarkdown(newText), [newText]);
  const alignment = useMemo(() => alignBlocks(oldBlocks, newBlocks), [oldBlocks, newBlocks]);
  const summary = useMemo(() => summarizeAlignment(alignment), [alignment]);

  const rows: Row[] = useMemo(
    () =>
      alignment.entries.map((e, i) => ({
        key: `${i}-${e.kind}`,
        oldBlock: e.oldBlock,
        newBlock: e.newBlock,
        kind: e.kind,
        similarity: e.similarity,
      })),
    [alignment]
  );

  const onScroll = (source: "old" | "new") => () => {
    if (syncing.current) return;
    const src = source === "old" ? oldRef.current : newRef.current;
    const dst = source === "old" ? newRef.current : oldRef.current;
    if (!src || !dst) return;
    syncing.current = true;
    const ratio = src.scrollTop / Math.max(1, src.scrollHeight - src.clientHeight);
    dst.scrollTop = ratio * Math.max(0, dst.scrollHeight - dst.clientHeight);
    requestAnimationFrame(() => (syncing.current = false));
  };

  const loadFixture = (idx: number) => {
    setFixtureIdx(idx);
    setOldText(FIXTURES[idx].oldText);
    setNewText(FIXTURES[idx].newText);
    setActiveIdx(null);
  };

  const severityClass = `sev-${summary.severity}`;

  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>NoteDiff</h1>
          <p className="tagline">Local-first side-by-side Markdown diff</p>
        </div>
        <div className="fixture-picker">
          <label htmlFor="fixture">Sample fixture</label>
          <select id="fixture" value={fixtureIdx} onChange={(e) => loadFixture(Number(e.target.value))}>
            {FIXTURES.map((f, i) => <option key={f.name} value={i}>{f.name}</option>)}
          </select>
        </div>
      </header>

      <section className="summary-bar">
        <span className={`severity-badge ${severityClass}`}>{summary.severity}</span>
        <div className="summary-text">
          <strong>{summary.headline}</strong>
          <span className="counts">
            {summary.added} added · {summary.removed} removed · {summary.modified} modified · {summary.equal} unchanged
          </span>
        </div>
      </section>

      <section className="prose">
        {summary.prose.map((p, i) => <p key={i}>{p}</p>)}
      </section>

      <section className="editor-row">
        <label className="editor-label">Old</label>
        <textarea value={oldText} onChange={(e) => setOldText(e.target.value)} spellCheck={false} />
      </section>
      <section className="editor-row">
        <label className="editor-label">New</label>
        <textarea value={newText} onChange={(e) => setNewText(e.target.value)} spellCheck={false} />
      </section>

      <section className="diff-grid">
        <div className="pane-header">Before</div>
        <div className="pane-header">After</div>
        <div className="pane" ref={oldRef} onScroll={onScroll("old")}>
          {rows.map((r, i) => (
            <div
              key={r.key}
              className={`block-row ${r.kind} ${activeIdx === i ? "active" : ""}`}
              onMouseEnter={() => setActiveIdx(i)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              {r.oldBlock ? (
                <>
                  <div className="block-meta">{r.oldBlock.type} · L{r.oldBlock.startLine}–{r.oldBlock.endLine}</div>
                  <BlockContent block={r.oldBlock} side="old" counterpart={r.newBlock} />
                </>
              ) : <div className="placeholder">—</div>}
            </div>
          ))}
        </div>
        <div className="pane" ref={newRef} onScroll={onScroll("new")}>
          {rows.map((r, i) => (
            <div
              key={r.key}
              className={`block-row ${r.kind} ${activeIdx === i ? "active" : ""}`}
              onMouseEnter={() => setActiveIdx(i)}
              onMouseLeave={() => setActiveIdx(null)}
            >
              {r.newBlock ? (
                <>
                  <div className="block-meta">{r.newBlock.type} · L{r.newBlock.startLine}–{r.newBlock.endLine}</div>
                  <BlockContent block={r.newBlock} side="new" counterpart={r.oldBlock} />
                </>
              ) : <div className="placeholder">—</div>}
            </div>
          ))}
        </div>
      </section>

      <section className="changes">
        <h2>Changes</h2>
        {summary.changes.length === 0 ? (
          <p className="muted">No changes detected.</p>
        ) : (
          <ul>
            {summary.changes.map((c, i) => (
              <li key={i} className={`change-${c.kind}`}>
                <span className="change-kind">{c.kind}</span>
                <span className="change-section">{c.section}</span>
                <span className="change-detail">{c.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
