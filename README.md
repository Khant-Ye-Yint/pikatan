# Pikatan

**JLPT N2 vocabulary on your phone, with Burmese meanings.**

Pikatan turns the *スピードマスター N2 語彙* word lists (Burmese edition by I.G.M Japanese Language Centre) into an app you can study from anywhere. Read a chapter's word list like the book, cover one side to test yourself, then drill it with flashcards that remember what you already know.

- 1,804 words in 45 chapters, in the same order as the book
- Japanese word, reading and Burmese meaning for every word, plus 130 example sentences
- Works offline and installs to your home screen like an app
- No account and no sign-up. Your progress stays on your device.

<p>
  <img src="docs/screenshots/home.png" alt="Chapter list with overall progress" width="640">
</p>
<p>
  <img src="docs/screenshots/word-list-phone.png" alt="Word list on a phone" width="210">
  <img src="docs/screenshots/flashcard-front-phone.png" alt="Flashcard front" width="210">
  <img src="docs/screenshots/flashcard-back-phone.png" alt="Flashcard back with the Burmese meaning" width="210">
</p>

---

## How to study with Pikatan

### 1. Pick a chapter

The home screen lists all 45 chapters with their Japanese and Burmese titles. The bar on each chapter shows your progress:

| Colour | Meaning |
| --- | --- |
| Green | Words you know |
| Yellow | Words you are still learning |
| Empty | Words you haven't studied yet |

A chapter where you know every word gets a red **済** stamp.

### 2. Read the word list

Tapping a chapter opens its word list, laid out like the book: number, word, reading and meaning. Example sentences appear under the words that have them. You can switch them off with **Examples**.

**Cover** hides one column, like laying a sheet of paper over the page:

- **မြန်မာ** hides the meanings. Look at the Japanese and try to recall the meaning.
- **日本語** hides the words and readings. Look at the meaning and try to recall the Japanese.
- Tap a row to peek at it. Tap it again to cover it.

Use **Previous chapter** and **Next chapter** at the bottom to move through the book.

### 3. Study with flashcards

Press **Study flashcards**. You get one card at a time, shuffled.

1. Look at the word and try to remember the meaning.
2. Tap the card, or press **Show answer**, to flip it.
3. Answer honestly:
   - **Again**: you didn't know it. The card comes back a few cards later in the same round.
   - **Got it**: you knew it. Get it right twice in a row and the word is marked as known.

At the end of a round you see how many you got on the first try. You can then **Review missed** to repeat only the words you got wrong, or start the **Next round**.

Flashcard options at the top of the screen:

- **Front: 日本語 / မြန်မာ** chooses which side you see first: Japanese to Burmese, or Burmese to Japanese.
- **Reading on front** shows the kana reading with the word, which helps with kanji you don't know yet.
- **Skip known cards in new rounds** (below the card) focuses each new round on words you haven't learned yet.

Made a mistake? Press **Undo** under the card to take back your last answer.

#### Shortcuts

| Action | Phone | Keyboard |
| --- | --- | --- |
| Flip the card | Tap the card | `Space` or `Enter` |
| Got it | Swipe right | `→` |
| Again | Swipe left | `←` |
| Undo | **Undo** button | `Ctrl` + `Z` |
| Back to the word list | Back arrow | `Esc` |

### 4. Install it on your phone

Pikatan works without internet once you've opened it.

- **Android (Chrome):** open the site, tap the **⋮** menu, then **Add to Home screen** or **Install app**.
- **iPhone (Safari):** open the site, tap **Share**, then **Add to Home Screen**.

Open each chapter once while you're online and its fonts are saved for offline use.

### 5. Keep your progress safe

Progress is saved in your browser on this device only. Clearing browser data erases it, and it doesn't follow you to another phone or computer. To keep it or move it:

- **Export progress** (at the bottom of the home screen) downloads a small backup file.
- **Import progress** on the other device loads that file.
- **Reset chapter** (on the flashcard screen) or **Reset all** (on the home screen) starts over.

---

## Running it yourself

### Requirements

- [Node.js](https://nodejs.org/) 20 or newer

### Start the app

```bash
git clone <this-repo-url> pikatan
cd pikatan
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173. Because of `--host`, phones on the same Wi-Fi can open the network address too.

### Build for the web

```bash
npm run build      # outputs a static site to dist/
npm run preview    # serves dist/ at http://localhost:4173 to check it
```

`dist/` is a plain static site with relative paths and hash-based routing. You can upload it to any static host, such as GitHub Pages, Netlify, Vercel or Cloudflare Pages, including under a sub-path like `https://you.github.io/pikatan/`.

**GitHub Pages, quickest way:** build, then push the contents of `dist/` to a `gh-pages` branch and select that branch under *Settings, Pages*.

```bash
npm run build
npx gh-pages -d dist
```

---

## How the word data was made

The vocabulary in `src/data/vocab.json` was extracted from the book's PDF. You only need this section if you want to rebuild it.

The Burmese text in the PDF uses **Zawgyi** fonts with broken text mappings, so copying text out of the PDF gives garbled Burmese. The extractor works around this:

1. `scripts/extract.py` reads the PDF with PyMuPDF. It splits the table into rows using the ruling lines, and recovers the Burmese by mapping each glyph back through the embedded Zawgyi font's own character map. Example-sentence rows and chapter 25's affix groups (`不～`, `～者`…) are attached to the right words.
2. `scripts/convert.mjs` converts the Zawgyi text to standard **Unicode Burmese** with [Rabbit](https://github.com/Rabbit-Converter/Rabbit). It rejoins Burmese meanings that Excel wrapped mid-word, fixes a few known glyph-order cases, and checks that no Zawgyi-only characters remain.

To run it, put the PDF in the project folder as `4.N2 Speed Master Vocab(IGM).pdf`, then:

```bash
python3 -m venv .venv
.venv/bin/pip install pymupdf fonttools
npm run data:extract     # PDF -> data/raw.json (Burmese still in Zawgyi)
npm run data:convert     # raw.json -> src/data/vocab.json (Unicode Burmese)
```

Each card in `vocab.json` looks like this:

```json
{ "id": "1-001", "word": "祝日", "reading": "しゅくじつ", "meaning": "အများပြည်သူရုံးပိတ်ရက်" }
```

Cards can also have `examples` (a list of Japanese sentences) and `group` (the affix heading in chapter 25).

Found a wrong meaning or a typo? Please open an issue with the chapter number and the word.

---

## Project layout

```
src/
  pages/ChapterList.tsx       home: chapters, overall progress, backup
  pages/WordList.tsx          a chapter's word list with Cover mode
  pages/Study.tsx             flashcard rounds, summary, undo
  components/Flashcard.tsx    the ring-bound card
  components/ChapterHeader.tsx
  lib/progress.ts             progress saved in localStorage
  data/vocab.json             generated word data
scripts/
  extract.py                  PDF -> raw rows (Zawgyi)
  convert.mjs                 Zawgyi -> Unicode, validation
```

Built with React, TypeScript, Vite and vite-plugin-pwa. Fonts: Dela Gothic One, Noto Sans JP and Noto Sans Myanmar.

## Credits

The word lists and Burmese meanings come from the *スピードマスター N2 語彙* Burmese edition prepared by **Ingyinn Moe, I.G.M Japanese Language Centre**. All rights to that material stay with its authors. This project is a study tool for learners and is not affiliated with them. The source PDF is not included in this repository.
