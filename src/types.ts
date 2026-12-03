export type Card = {
  id: string;
  word: string;
  reading: string;
  meaning: string;
  group?: string;
  examples?: string[];
};
export type Chapter = { id: number; ja: string; mm: string; cards: Card[] };
export type Vocab = { source: string; chapters: Chapter[] };
