import { useMemo, useRef } from 'react';
import type { Vocab } from '../types';
import { chapterStats, resetCards, type Progress } from '../lib/progress';

type Props = { vocab: Vocab; progress: Progress; setProgress: (p: Progress) => void };

export default function ChapterList({ vocab, progress, setProgress }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const allIds = useMemo(() => vocab.chapters.flatMap((c) => c.cards.map((x) => x.id)), [vocab]);
  const total = chapterStats(progress, allIds);
  const pct = Math.round((total.known / total.total) * 100);

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(progress)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pikatan-progress-${new Date().toLocaleDateString('en-CA')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importProgress = async (f: File | undefined) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (typeof data !== 'object' || Array.isArray(data)) throw new Error();
      setProgress({ ...progress, ...data });
    } catch {
      alert('This file is not a Pikatan progress backup.');
    }
  };
  const resetAll = () => {
    if (confirm('Reset progress for all chapters?')) setProgress(resetCards(progress, allIds));
  };

  return (
    <div className="page">
      <header className="top band">
        <div className="brand">
          <h1>Pikatan</h1>
          <p className="sub">スピードマスター N2 vocabulary with Burmese meanings</p>
        </div>
        <div className="overall box">
          <div className="overall-num">
            <span className="big">{total.known}</span>
            <span> of {total.total.toLocaleString()} words known</span>
          </div>
          <div className="meter" aria-label={`${pct}% known`}>
            <span className="known" style={{ width: `${(total.known / total.total) * 100}%` }} />
            <span className="learning" style={{ width: `${(total.learning / total.total) * 100}%` }} />
          </div>
          <div className="legend">
            <span><i className="dot known" />Known {total.known}</span>
            <span><i className="dot learning" />Learning {total.learning}</span>
            <span><i className="dot" />New {total.fresh}</span>
          </div>
        </div>
      </header>

      <main className="band">
        <h2 className="section-title">45 chapters, in book order</h2>
        <ol className="grid">
          {vocab.chapters.map((c) => {
            const st = chapterStats(progress, c.cards.map((x) => x.id));
            const done = st.known === st.total;
            return (
              <li key={c.id}>
                <a className={`tile ${done ? 'done' : ''}`} href={`#/ch/${c.id}`}>
                  <span className="tile-n">{c.id}</span>
                  {done && <span className="hanko" title="Chapter complete">済</span>}
                  <span className="tile-ja jp">{c.ja}</span>
                  <span className="tile-mm my">{c.mm || ' '}</span>
                  <span className="tile-foot">
                    <span className="meter small">
                      <span className="known" style={{ width: `${(st.known / st.total) * 100}%` }} />
                      <span className="learning" style={{ width: `${(st.learning / st.total) * 100}%` }} />
                    </span>
                    <span className="count">{st.known}/{st.total}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </main>

      <footer className="band foot">
        <p>Progress is saved on this device only. Back it up to move it to another phone or computer.</p>
        <div className="row">
          <button className="btn" onClick={exportProgress}>Export progress</button>
          <button className="btn" onClick={() => fileRef.current?.click()}>Import progress</button>
          <button className="btn danger" onClick={resetAll}>Reset all</button>
          <input ref={fileRef} id="import-file" type="file" accept="application/json" hidden
            onChange={(e) => { importProgress(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <p className="credit">Word lists and Burmese meanings: I.G.M Japanese Language Centre (Ingyinn Moe). For private class study.</p>
      </footer>
    </div>
  );
}
