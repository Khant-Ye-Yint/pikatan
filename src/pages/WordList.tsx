import { useMemo, useState } from 'react';
import type { Chapter } from '../types';
import { chapterStats, type Progress } from '../lib/progress';
import ChapterHeader from '../components/ChapterHeader';

type Props = { chapter: Chapter; prev?: Chapter; next?: Chapter; progress: Progress };
type Hide = 'none' | 'meaning' | 'word';

const STATUS = ['New', 'Learning', 'Known'];

// Book-style word table for studying on a phone. "Cover" hides one side like a sheet
// of paper over the page; tap a row to peek at it.
export default function WordList({ chapter, prev, next, progress }: Props) {
  const [hide, setHide] = useState<Hide>('none');
  const [peek, setPeek] = useState<Set<string>>(new Set());
  const [showExamples, setShowExamples] = useState(true);
  const stats = chapterStats(progress, chapter.cards.map((c) => c.id));

  // Insert group headings (chapter 25 affix groups) before the first card of each group.
  const rows = useMemo(() => {
    const out: ({ kind: 'group'; label: string } | { kind: 'card'; i: number })[] = [];
    let g: string | undefined;
    chapter.cards.forEach((c, i) => {
      if (c.group && c.group !== g) out.push({ kind: 'group', label: c.group });
      g = c.group;
      out.push({ kind: 'card', i });
    });
    return out;
  }, [chapter]);

  const setCover = (h: Hide) => { setHide(h); setPeek(new Set()); };
  const toggle = (id: string) => {
    if (hide === 'none') return;
    const n = new Set(peek);
    n.has(id) ? n.delete(id) : n.add(id);
    setPeek(n);
  };

  return (
    <div className="page">
      <ChapterHeader chapter={chapter} back={{ href: '#/', label: 'All chapters' }} known={stats.known} learning={stats.learning}>
        <a className="btn reveal" href={`#/ch/${chapter.id}/study`}>Study flashcards</a>
      </ChapterHeader>

      <main className="band list-main">
        <div className="toolbar">
          <div className="seg" role="group" aria-label="Cover a column">
            <span className="seg-label">Cover</span>
            {(['none', 'meaning', 'word'] as Hide[]).map((h) => (
              <button key={h} className={`chip ${hide === h ? 'on' : ''}`} aria-pressed={hide === h} onClick={() => setCover(h)}>
                {h === 'none' ? 'Nothing' : h === 'meaning' ? 'မြန်မာ' : '日本語'}
              </button>
            ))}
          </div>
          <label className="check">
            <input id="show-examples" type="checkbox" checked={showExamples} onChange={(e) => setShowExamples(e.target.checked)} />
            Examples
          </label>
        </div>
        {hide !== 'none' && <p className="tip">Tap a row to peek. Tap again to cover it.</p>}

        <ol className={`vocab hide-${hide}`}>
          <li className="vhead" aria-hidden="true"><span>#</span><span>Word</span><span>Reading</span><span>Meaning</span></li>
          {rows.map((r, k) => {
            if (r.kind === 'group') return <li key={`g${k}`} className="vgroup my" lang="my">{r.label}</li>;
            const c = chapter.cards[r.i];
            const st = progress[c.id]?.s ?? 0;
            const open = peek.has(c.id);
            return (
              <li key={c.id} className={`vrow ${open ? 'peek' : ''} ${hide !== 'none' ? 'tappable' : ''}`} onClick={() => toggle(c.id)}>
                <span className="vnum"><i className={`dot s${st}`} title={STATUS[st]} />{r.i + 1}</span>
                <span className="vword jp cover-word" lang="ja">{c.word}</span>
                <span className="vread jp cover-word" lang="ja">{c.reading}</span>
                <span className="vmean my cover-meaning" lang="my">{c.meaning}</span>
                {showExamples && c.examples?.length ? (
                  <span className="vex jp cover-word" lang="ja">{c.examples.join(' / ')}</span>
                ) : null}
              </li>
            );
          })}
        </ol>

        <nav className="pager">
          {prev ? <a className="btn pg" href={`#/ch/${prev.id}`}><small>Previous chapter</small><span className="jp">{prev.id}. {prev.ja}</span></a> : <span />}
          <a className="btn reveal" href={`#/ch/${chapter.id}/study`}>Study flashcards</a>
          {next ? <a className="btn pg next" href={`#/ch/${next.id}`}><small>Next chapter</small><span className="jp">{next.id}. {next.ja}</span></a> : <span />}
        </nav>
      </main>
    </div>
  );
}
