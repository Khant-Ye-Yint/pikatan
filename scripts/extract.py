"""Extract vocab rows from the IGM Speed Master N2 PDF -> raw JSON (Burmese still Zawgyi).

Japanese comes out as normal text. Burmese is drawn with Zawgyi fonts whose
ToUnicode maps are broken, so glyph ids are mapped back through each embedded
font's own cmap to recover the Zawgyi string; scripts/convert.mjs then converts
Zawgyi -> Unicode.

Rows are split using the table's horizontal ruling lines; columns are fixed by
the vertical lines (x = 18 | 175 | 352 | 538). A band whose text crosses the
column lines is a merged "example sentence" row belonging to the card above.

usage: python -I scripts/extract.py <pdf> <out.json>
"""
import io, json, re, sys
import pymupdf
from fontTools.ttLib import TTFont

pdf, outp = sys.argv[1], sys.argv[2]
doc = pymupdf.open(pdf)
COL1, COL2 = 175, 352
cmaps = {}

def gid_map(xref):
    if xref not in cmaps:
        f = TTFont(io.BytesIO(doc.extract_font(xref)[3]))
        m = {}
        for cp, g in (f.getBestCmap() or {}).items():
            m.setdefault(f.getGlyphID(g), cp)
        cmaps[xref] = m
    return cmaps[xref]

def spans(page):
    xrefs = {x[3].split('+')[-1]: x[0] for x in page.get_fonts(full=True)}
    res, seen = [], set()
    for sp in page.get_texttrace():
        fn = sp['font']; zg = 'awgyi' in fn.lower()
        out = []
        for c in sp['chars']:
            u, g = c[0], c[1]
            if zg:
                if g < 0: continue  # continuation of a multi-char ToUnicode entry
                cp = gid_map(xrefs[fn]).get(g) if fn in xrefs else None
                out.append(chr(cp) if cp else chr(u))
            else:
                out.append(chr(u))
        t = ''.join(out)
        if not t.strip(): continue
        x0, y0, x1, y1 = sp['bbox']
        key = (t, round(x0), round(y0))
        if key in seen: continue  # headings are drawn twice (fill + stroke)
        seen.add(key)
        res.append(dict(t=t, x0=x0, x1=x1, y0=y0, y1=y1, cy=(y0 + y1) / 2, zg=zg))
    return res

def lines_of(ss):
    ss = sorted(ss, key=lambda s: s['cy'])
    groups = []
    for s in ss:
        if groups and abs(s['cy'] - groups[-1][-1]['cy']) <= 4: groups[-1].append(s)
        else: groups.append([s])
    out = []
    for g in groups:
        g.sort(key=lambda s: s['x0'])
        buf = ''
        for i, s in enumerate(g):
            if i and s['x0'] - g[i-1]['x1'] > 2.5: buf += ' '
            buf += s['t']
        buf = re.sub(r'[ 　]+', ' ', buf).strip()
        if buf: out.append(buf)
    return out

def hsegs(page):
    """Horizontal ruling segments as (y, x0, x1); y values within 2pt are snapped together."""
    segs = []
    for d in page.get_drawings():
        for it in d['items']:
            if it[0] == 'l' and abs(it[1].y - it[2].y) < 0.5 and abs(it[1].x - it[2].x) > 20:
                segs.append((it[1].y, min(it[1].x, it[2].x), max(it[1].x, it[2].x)))
            elif it[0] == 're' and it[1].height < 1.5 and it[1].width > 20:
                segs.append((it[1].y0, it[1].x0, it[1].x1))
    segs.sort(); ys = []
    for y, _, _ in segs:
        if not ys or y - ys[-1] > 2: ys.append(y)
    snap = lambda y: min(ys, key=lambda v: abs(v - y))
    return ys, [(snap(y), a, b) for y, a, b in segs]

def ruled(segs, y, x):
    return any(sy == y and a - 1 <= x <= b + 1 for sy, a, b in segs)

HEAD = re.compile(r'^\s*([０-９0-9]+)\s*[．.]\s*(\S.*)$')
FULL2HALF = str.maketrans('０１２３４５６７８９', '0123456789')
chapters, cards = [], []
cur_ch = None

def is_example(word, reading, meaning, prev=None):
    if not reading and not meaning and prev and word[:2] == prev['word'][:2] and len(word) > len(prev['word'].split('～')[0]) + 2:
        return True
    return not reading and not meaning and (word.endswith(('。', '？', '?', '」')) or ('、' in word and len(word) > 8)
                                              or len(word) >= 7)

MY = re.compile(r'[\u1000-\u109f]')
group = None
for pno, page in enumerate(doc, 1):
    ss = spans(page)
    ys, segs = hsegs(page)
    if len(ys) < 2: continue
    H = page.rect.height
    body = [s for s in ss if 45 < s['cy'] < H - 45]  # drop page number + footer
    # chapter headings anywhere on the page (some chapters start mid-page)
    heads = []
    by_line = {}
    for s in body:
        by_line.setdefault(round(s['cy'] / 6), []).append(s)
    for k in sorted(by_line):
        g = sorted(by_line[k], key=lambda s: s['x0'])
        ja = ''.join(s['t'] for s in g if not s['zg'])
        m = HEAD.match(ja)
        if m and g[0]['x0'] < 60:
            n = int(m.group(1).translate(FULL2HALF))
            title = re.sub(r'[\s(（]+$', '', m.group(2)).strip()
            hy = g[0]['cy']
            mm = [s for s in body if s['zg'] and abs(s['cy'] - hy) < 10 and s['x0'] < 400]
            heads.append((hy, n, title, ' '.join(lines_of(mm))))
    # build bands with per-column text and merge flags
    bands = []
    for a, b in zip(ys, ys[1:]):
        for hy, n, title, mm in heads:
            if hy < b and (cur_ch is None or cur_ch['n'] != n):
                cur_ch = {'n': n, 'ja': title, 'mm_zg': mm, 'page': pno}; chapters.append(cur_ch); group = None
        band = [s for s in body if a < s['cy'] < b and not any(abs(s['cy'] - h[0]) < 6 for h in heads)]
        crosses = any(s['x0'] < COL1 - 3 and s['x1'] > COL1 + 3 for s in band) or \
                  any(s['x0'] < COL2 - 3 and s['x1'] > COL2 + 3 and not s['zg'] for s in band)
        bands.append(dict(a=a, ch=cur_ch['n'] if cur_ch else 0, empty=not band, crosses=crosses, all=band,
                          c1=[s for s in band if s['x1'] <= COL1 + 3],
                          c2=[s for s in band if s['x0'] >= COL1 - 3 and s['x1'] <= COL2 + 3],
                          c3=[s for s in band if s['x0'] >= COL2 - 3],
                          join1=bool(bands) and not ruled(segs, a, 90),
                          join3=bool(bands) and not ruled(segs, a, 450)))
    # group bands: a card spans bands joined in column 1; meaning collects column-3 groups touching it
    i = 0
    while i < len(bands):
        bd = bands[i]
        if bd['empty']: i += 1; continue
        if bd['crosses']:
            if cards: cards[-1].setdefault('examples', []).append(' '.join(lines_of(bd['all'])))
            i += 1; continue
        j = i + 1
        while j < len(bands) and bands[j]['join1'] and not bands[j]['crosses']: j += 1
        # extend over column-3 merges in both directions
        lo, hi = i, j
        while lo > 0 and bands[lo]['join3']: lo -= 1
        while hi < len(bands) and bands[hi]['join3']: hi += 1
        c1 = sum((bands[k]['c1'] for k in range(i, j)), [])
        c2 = sum((bands[k]['c2'] for k in range(i, j)), [])
        c3 = sum((bands[k]['c3'] for k in range(lo, hi)), [])
        word = ' '.join(lines_of(c1)); reading = ' '.join(lines_of(c2)); meaning = lines_of(c3)
        i = j
        if not word: continue
        if MY.search(word) and not reading and not meaning:   # chapter 25 affix group header
            group = word; continue
        if cards and is_example(word, reading, meaning, cards[-1]):
            cards[-1].setdefault('examples', []).append(word); continue
        cards.append({'page': pno, 'chapter': bd['ch'], 'word': word, 'reading': reading,
                      'meaning_zg': meaning, 'group_zg': group if bd['ch'] == 25 else None})
    for hy, n, title, mm in heads:  # a heading below the last table starts a chapter for the next page
        if hy >= ys[-1] and cur_ch['n'] != n:
            cur_ch = {'n': n, 'ja': title, 'mm_zg': mm, 'page': pno}; chapters.append(cur_ch); group = None

json.dump({'chapters': chapters, 'cards': cards}, open(outp, 'w'), ensure_ascii=False, indent=1)
print('chapters', len(chapters), [c['n'] for c in chapters], 'cards', len(cards), file=sys.stderr)
print('no meaning', sum(1 for c in cards if not c['meaning_zg']), 'examples', sum(len(c.get('examples', [])) for c in cards), file=sys.stderr)
