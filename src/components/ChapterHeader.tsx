import type { ReactNode } from 'react';
import type { Chapter } from '../types';
import BackLink from './BackLink';

type Props = {
  chapter: Chapter;
  back: { href: string; label: string };
  known: number;
  learning: number;
  children?: ReactNode; // actions aligned to the title's baseline
};

// Shared header for a chapter's word list and flashcards. Sits in the same column as the page body.
export default function ChapterHeader({ chapter, back, known, learning, children }: Props) {
  const total = chapter.cards.length;
  return (
    <header className="ch-head">
      <div className="ch-head-in">
        <div className="ch-bar">
          <BackLink href={back.href} label={back.label} />
          <div className="ch-progress" aria-label={`${known} of ${total} words known`}>
            <span className="count">{total} words</span>
            <span className="meter">
              <span className="known" style={{ width: `${(known / total) * 100}%` }} />
              <span className="learning" style={{ width: `${(learning / total) * 100}%` }} />
            </span>
            <span className="count">{known} known</span>
          </div>
        </div>
        <div className="ch-main">
          <span className="ch-tab" aria-label={`Chapter ${chapter.id}`}>{chapter.id}</span>
          <div className="ch-titles">
            <h1 className="jp" lang="ja">{chapter.ja}</h1>
            {chapter.mm && <p className="my" lang="my">{chapter.mm}</p>}
          </div>
          {children && <div className="ch-actions">{children}</div>}
        </div>
      </div>
    </header>
  );
}
