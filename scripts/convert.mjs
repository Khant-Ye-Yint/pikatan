// Convert raw extractor output (Zawgyi) to Unicode Burmese and write data/vocab.json.
// usage: node scripts/convert.mjs <raw.json> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const Rabbit = require('rabbit-node');

const [, , rawPath, outPath] = process.argv;
const raw = JSON.parse(readFileSync(rawPath, 'utf8'));
const MY = /[က-႟]/;
const zg = (s) => (s && MY.test(s) ? Rabbit.zg2uni(s) : s || '');
// Normalise Burmese mark order (dot-below after vowel signs) and drop U+FFFD: the two cells that
// have it show an empty box in the printed book too (見事, 単位を取る).
const marks = (s) => s.replace(/\u1037([\u102d\u102e\u102f\u1030\u1032\u1036]+)/g, '$1\u1037').replace(/\uFFFD/g, '');
const tidy = (s) => marks(fix(s)).replace(/\s+/g, ' ').replace(/\s*([)）])/g, '$1').replace(/([(（])\s*/g, '$1').trim();

// Zawgyi-only glyph code points that should never survive conversion.
const ZG_LEFTOVER = /[ၠ-႗]|္(?![က-အ])/;
const problems = [];
// Excel wrapped long Burmese cells mid-word, so Burmese-to-Burmese line breaks are joined
// without a space. Join before converting: Zawgyi vowel order can straddle the break.
const joinLines = (lines) => lines.reduce((acc, ln) => {
  if (!acc) return ln;
  const glue = MY.test(acc.at(-1)) && MY.test(ln[0]) ? '' : ' ';
  return acc + glue + ln;
}, '');
// A few words whose glyph order the generic converter can't untangle (kinzi drawn after the vowel).
const FIXES = [['တနလာၤ', 'တနင်္လာ'], ['သချာၤ', 'သင်္ချာ'], ['ယောကျာၤး', 'ယောက်ျား']];
const fix = (s) => FIXES.reduce((t, [a, b]) => t.split(a).join(b), s);

const chapters = raw.chapters.map((c) => ({
  id: c.n, ja: tidy(c.ja).replace(/“[^”]*”$/, ''), mm: tidy(zg(c.mm_zg).replace(/^[(（]|[)）]$/g, '')), cards: [],
}));
const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));
for (const r of raw.cards) {
  const ch = byId[r.chapter];
  const card = {
    id: `${r.chapter}-${String(ch.cards.length + 1).padStart(3, '0')}`,
    word: tidy(zg(r.word)),
    reading: tidy(r.reading),
    meaning: tidy(zg(joinLines(r.meaning_zg))),
  };
  if (r.group_zg) card.group = tidy(zg(r.group_zg));
  if (r.examples?.length) card.examples = r.examples.map((e) => tidy(zg(e)));
  if (/^[぀-ゟー～ ]+$/.test(card.word) && card.reading === card.word) card.reading = '';
  for (const k of ['word', 'meaning', 'group']) if (card[k] && ZG_LEFTOVER.test(card[k])) problems.push(`${card.id} ${k}: ${card[k]}`);
  if (/\uFFFD/.test(card.meaning)) problems.push(`${card.id} unmapped glyph: ${card.meaning}`);
  if (!card.meaning) problems.push(`${card.id} no meaning: ${card.word}`);
  ch.cards.push(card);
}
writeFileSync(outPath, JSON.stringify({ source: 'スピードマスター N2 語彙 (IGM Burmese edition)', chapters }, null, 1));
const total = chapters.reduce((n, c) => n + c.cards.length, 0);
console.log(`chapters ${chapters.length}, cards ${total}, problems ${problems.length}`);
problems.slice(0, 40).forEach((p) => console.log('  ' + p));
