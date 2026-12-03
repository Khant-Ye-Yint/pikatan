import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Chapter } from '../types';
import { answer, chapterStats, resetCards, type Progress, type Settings } from '../lib/progress';
import Flashcard from '../components/Flashcard';
import ChapterHeader from '../components/ChapterHeader';

type Props = {
  chapter: Chapter;
  progress: Progress;
  setProgress: (p: Progress) => void;
  settings: Settings;
  setSettings: (s: Settings) => void;
};

type Session = { queue: string[]; size: number; got: string[]; missed: string[]; seen: number };

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function buildDeck(chapter: Chapter, progress: Progress, onlyUnknown: boolean, ids?: string[]): string[] {
  if (ids) return shuffle(ids);
  const all = chapter.cards.map((c) => c.id);
  const notKnown = all.filter((id) => (progress[id]?.s ?? 0) !== 2);
  const known = all.filter((id) => (progress[id]?.s ?? 0) === 2);
  if (onlyUnknown && notKnown.length) return shuffle(notKnown);
  return [...shuffle(notKnown), ...shuffle(known)];
}

export default function Study({ chapter, progress, setProgress, settings, setSettings }: Props) {
  const byId = useMemo(() => Object.fromEntries(chapter.cards.map((c) => [c.id, c])), [chapter]);
  const newSession = (ids?: string[]): Session => {
    const queue = buildDeck(chapter, progress, settings.onlyUnknown, ids);
    return { queue, size: queue.length, got: [], missed: [], seen: 0 };
  };
  const [session, setSession] = useState<Session>(() => newSession());
  const [flipped, setFlipped] = useState(false);
  const [history, setHistory] = useState<{ session: Session; progress: Progress }[]>([]);

  const currentId = session.queue[0];
  const card = currentId ? byId[currentId] : undefined;
  const stats = chapterStats(progress, chapter.cards.map((c) => c.id));

  const respond = useCallback((gotIt: boolean) => {
    if (!currentId) return;
    setHistory((h) => [...h.slice(-30), { session, progress }]);
    setProgress(answer(progress, currentId, gotIt));
    const rest = session.queue.slice(1);
    if (gotIt) {
      setSession({ ...session, queue: rest, seen: session.seen + 1,
        got: session.missed.includes(currentId) ? session.got : [...session.got, currentId] });
    } else {
      const at = Math.min(rest.length, 3 + Math.floor(Math.random() * 3));
      rest.splice(at, 0, currentId);
      setSession({ ...session, queue: rest, seen: session.seen + 1,
        missed: session.missed.includes(currentId) ? session.missed : [...session.missed, currentId],
        got: session.got.filter((x) => x !== currentId) });
    }
    setFlipped(false);
  }, [currentId, session, progress, setProgress]);

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory(history.slice(0, -1));
    setSession(last.session);
    setProgress(last.progress);
    setFlipped(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped((f) => !f); }
      else if (flipped && (e.key === 'ArrowRight' || e.key === 'l')) respond(true);
      else if (flipped && (e.key === 'ArrowLeft' || e.key === 'h')) respond(false);
      else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) undo();
      else if (e.key === 'Escape') location.hash = `#/ch/${chapter.id}`;
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  });

  // A card is done for this round once it has left the queue for good.
  const total = session.size;
  const doneCount = total - new Set(session.queue).size;

  return (
    <div className="page study">
      <ChapterHeader chapter={chapter} back={{ href: `#/ch/${chapter.id}`, label: 'Word list' }} known={stats.known} learning={stats.learning}>
        <div className="chips" role="group" aria-label="Study options">
          <button className={`chip ${settings.dir === 'ja-mm' ? 'on' : ''}`}
            onClick={() => setSettings({ ...settings, dir: settings.dir === 'ja-mm' ? 'mm-ja' : 'ja-mm' })}>
            Front: {settings.dir === 'ja-mm' ? '日本語' : 'မြန်မာ'}
          </button>
          <button className={`chip ${settings.showReading ? 'on' : ''}`} aria-pressed={settings.showReading}
            onClick={() => setSettings({ ...settings, showReading: !settings.showReading })}>
            Reading on front
          </button>
        </div>
      </ChapterHeader>

      <main className="band study-main">
        <div className="session-bar">
          <div className="meter" aria-label={`${doneCount} of ${total} done this session`}>
            <span className="known" style={{ width: `${total ? (doneCount / total) * 100 : 100}%` }} />
          </div>
          <span className="count">{doneCount} / {total}</span>
        </div>

        {card ? (
          <>
            <Flashcard card={card} dir={settings.dir} showReading={settings.showReading} flipped={flipped}
              status={progress[card.id]?.s ?? 0} onFlip={() => setFlipped((f) => !f)} onSwipe={respond} />
            <div className="answer-bar">
              {flipped ? (
                <>
                  <button className="btn again" onClick={() => respond(false)}>
                    Again <kbd>←</kbd>
                  </button>
                  <button className="btn got" onClick={() => respond(true)}>
                    Got it <kbd>→</kbd>
                  </button>
                </>
              ) : (
                <button className="btn reveal" onClick={() => setFlipped(true)}>
                  Show answer <kbd>Space</kbd>
                </button>
              )}
            </div>
            <div className="under">
              <button className="link" onClick={undo} disabled={!history.length}>Undo</button>
              <span>{session.queue.length} left, {session.missed.length} missed</span>
            </div>
          </>
        ) : (
          <section className="summary box">
            <h2>Round finished</h2>
            <div className="sum-grid">
              <div className="sum got"><span className="big">{session.got.length}</span>first try</div>
              <div className="sum again"><span className="big">{session.missed.length}</span>needed again</div>
              <div className="sum known"><span className="big">{stats.known}/{stats.total}</span>known in chapter</div>
            </div>
            {session.missed.length > 0 && (
              <ul className="missed-list">
                {session.missed.map((id) => (
                  <li key={id}><span className="jp" lang="ja">{byId[id].word}</span><span className="my" lang="my">{byId[id].meaning}</span></li>
                ))}
              </ul>
            )}
            <div className="row">
              {session.missed.length > 0 && (
                <button className="btn again" onClick={() => { setSession(newSession(session.missed)); setHistory([]); }}>
                  Review missed ({session.missed.length})
                </button>
              )}
              <button className="btn got" onClick={() => { setSession(newSession()); setHistory([]); }}>
                {stats.known === stats.total ? 'Study all again' : 'Next round'}
              </button>
              <a className="btn" href={`#/ch/${chapter.id}`}>Word list</a>
            </div>
          </section>
        )}

        <div className="chapter-opts">
          <label className="check">
            <input id="only-unknown" type="checkbox" checked={settings.onlyUnknown}
              onChange={(e) => setSettings({ ...settings, onlyUnknown: e.target.checked })} />
            Skip known cards in new rounds
          </label>
          <button className="link danger" onClick={() => {
            if (confirm(`Reset progress for chapter ${chapter.id}?`)) {
              const p = resetCards(progress, chapter.cards.map((c) => c.id));
              setProgress(p);
              const queue = buildDeck(chapter, p, settings.onlyUnknown);
              setSession({ queue, size: queue.length, got: [], missed: [], seen: 0 });
              setHistory([]); setFlipped(false);
            }
          }}>Reset chapter</button>
        </div>
      </main>
    </div>
  );
}
