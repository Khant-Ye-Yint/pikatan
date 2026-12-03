import { useRef, useState } from 'react';
import type { Card } from '../types';
import type { Settings } from '../lib/progress';

type Props = {
  card: Card;
  dir: Settings['dir'];
  showReading: boolean;
  flipped: boolean;
  status: 0 | 1 | 2;
  onFlip: () => void;
  onSwipe: (gotIt: boolean) => void;
};

const STATUS = ['New', 'Learning', 'Known'];

export default function Flashcard({ card, dir, showReading, flipped, status, onFlip, onSwipe }: Props) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [dx, setDx] = useState(0);
  const long = card.word.length > 7;

  const word = (
    <div className={`word jp ${long ? 'long' : ''}`} lang="ja">{card.word}</div>
  );
  const reading = card.reading ? <div className="reading jp" lang="ja">{card.reading}</div> : null;
  const meaning = <div className="meaning my" lang="my"><mark>{card.meaning}</mark></div>;
  const group = card.group ? <div className="group my" lang="my">{card.group}</div> : null;

  const front = dir === 'ja-mm' ? (
    <>{group}{word}{showReading && reading}</>
  ) : (
    <>{group}<div className="meaning big my" lang="my">{card.meaning}</div></>
  );
  const back = (
    <>
      {group}
      <div className="back-head">
        <div className="word small jp" lang="ja">{card.word}</div>
        {reading}
      </div>
      {meaning}
      {card.examples?.length ? (
        <ul className="examples jp" lang="ja">
          {card.examples.map((e, i) => <li key={i}>{e}</li>)}
        </ul>
      ) : null}
    </>
  );

  return (
    <div
      className={`card-stage ${dx > 60 ? 'lean-right' : dx < -60 ? 'lean-left' : ''}`}
      onPointerDown={(e) => { start.current = { x: e.clientX, y: e.clientY }; }}
      onPointerMove={(e) => { if (start.current && flipped) setDx(e.clientX - start.current.x); }}
      onPointerUp={(e) => {
        const s = start.current; start.current = null; setDx(0);
        if (!s) return;
        const mx = e.clientX - s.x, my = e.clientY - s.y;
        if (flipped && Math.abs(mx) > 80 && Math.abs(mx) > Math.abs(my)) onSwipe(mx > 0);
        else if (Math.abs(mx) < 10 && Math.abs(my) < 10) onFlip();
      }}
      onPointerCancel={() => { start.current = null; setDx(0); }}
      role="button"
      tabIndex={0}
      aria-label={flipped ? 'Card back. Tap to flip.' : 'Card front. Tap to show the answer.'}
    >
      <svg className="ring" width="110" height="80" viewBox="0 0 110 80" aria-hidden="true">
        <path className="ring-halo" d="M45 76V34a24 24 0 0 1 48 0v8" />
        <path d="M45 76V34a24 24 0 0 1 48 0v8" />
      </svg>
      <div className={`flashcard ${flipped ? 'flipped' : ''}`} style={{ translate: `${dx * 0.35}px 0` }}>
        <div className="face front">
          <span className="hole" aria-hidden="true" />
          <span className={`status s${status}`}>{STATUS[status]}</span>
          <div className="face-body">{front}</div>
        </div>
        <div className="face back" aria-hidden={!flipped}>
          <span className="hole" aria-hidden="true" />
          <span className={`status s${status}`}>{STATUS[status]}</span>
          <div className="face-body">{back}</div>
        </div>
      </div>
    </div>
  );
}
