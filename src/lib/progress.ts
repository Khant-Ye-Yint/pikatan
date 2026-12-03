// Per-card learning state kept in localStorage (device only).
// status: 0 new, 1 learning, 2 known. streak = consecutive "Got it" answers.
export type CardState = { s: 0 | 1 | 2; k: number; t: number };
export type Progress = Record<string, CardState>;
export type Settings = { dir: 'ja-mm' | 'mm-ja'; showReading: boolean; onlyUnknown: boolean };

const PKEY = 'pikatan.progress.v1';
const SKEY = 'pikatan.settings.v1';
const KNOWN_AFTER = 2;

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? { ...fallback, ...JSON.parse(v) } : fallback;
  } catch {
    return fallback;
  }
}

export const loadProgress = (): Progress => read<Progress>(PKEY, {});
export const saveProgress = (p: Progress) => localStorage.setItem(PKEY, JSON.stringify(p));
export const loadSettings = (): Settings => read<Settings>(SKEY, { dir: 'ja-mm', showReading: false, onlyUnknown: true });
export const saveSettings = (s: Settings) => localStorage.setItem(SKEY, JSON.stringify(s));

export function answer(p: Progress, id: string, gotIt: boolean): Progress {
  const cur = p[id] ?? { s: 0, k: 0, t: 0 };
  const k = gotIt ? cur.k + 1 : 0;
  const s: CardState['s'] = gotIt ? (k >= KNOWN_AFTER ? 2 : Math.max(cur.s, 1) as 1 | 2) : 1;
  return { ...p, [id]: { s, k, t: Date.now() } };
}

export function chapterStats(p: Progress, ids: string[]) {
  let known = 0, learning = 0;
  for (const id of ids) {
    const s = p[id]?.s ?? 0;
    if (s === 2) known++;
    else if (s === 1) learning++;
  }
  return { known, learning, fresh: ids.length - known - learning, total: ids.length };
}

export function resetCards(p: Progress, ids: string[]): Progress {
  const next = { ...p };
  for (const id of ids) delete next[id];
  return next;
}
