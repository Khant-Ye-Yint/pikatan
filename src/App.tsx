import { useEffect, useState } from 'react';
import vocabJson from './data/vocab.json';
import type { Vocab } from './types';
import { loadProgress, loadSettings, saveProgress, saveSettings, type Progress, type Settings } from './lib/progress';
import ChapterList from './pages/ChapterList';
import Study from './pages/Study';
import WordList from './pages/WordList';

const vocab = vocabJson as Vocab;

// Hash routes: "#/" chapters, "#/ch/12" word list of chapter 12, "#/ch/12/study" flashcards.
type Route = { ch: number | null; study: boolean };
const parse = (): Route => {
  const m = location.hash.match(/^#\/ch\/(\d+)(\/study)?/);
  return m ? { ch: Number(m[1]), study: !!m[2] } : { ch: null, study: false };
};

export default function App() {
  const [route, setRoute] = useState<Route>(parse);
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    const on = () => { setRoute(parse()); scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => saveSettings(settings), [settings]);

  const idx = vocab.chapters.findIndex((c) => c.id === route.ch);
  const chapter = vocab.chapters[idx];
  if (chapter && !route.study) {
    return <WordList key={chapter.id} chapter={chapter} prev={vocab.chapters[idx - 1]} next={vocab.chapters[idx + 1]} progress={progress} />;
  }
  if (chapter) {
    return (
      <Study
        key={chapter.id}
        chapter={chapter}
        progress={progress}
        setProgress={setProgress}
        settings={settings}
        setSettings={setSettings}
      />
    );
  }
  return <ChapterList vocab={vocab} progress={progress} setProgress={setProgress} />;
}
