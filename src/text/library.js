/**
 * The text: books, chapters, verses and cards.
 *
 * `window.BIBLE` is set by start.js after the text is decrypted. Its format is described in docs/data.md.
 * Verses and cards are plain numbers everywhere else in the app: an index into VERSES or CARDS. Saved progress stores
 * verse indexes, so the order of the verses must never change; new books may only be added at the end.
 *
 * @typedef {{book: number, chapter: number, number: string, text: string, length: number}} Verse
 * @typedef {{firstVerse: number, endVerse: number, firstCard: number, endCard: number}} Chapter  end is exclusive
 * @typedef {{index: number, name: string, abbr: string, part: number, motifs: string, chapters: Chapter[],
 *   length: number, firstVerse: number, endVerse: number, firstCard: number, endCard: number}} Book
 * @typedef {{verse: number, text: string, heading: string, number: string, isLast: boolean}} CardPart
 *   A piece of a verse on a card. `number` is empty in the second and later pieces of a long verse.
 * @typedef {{book: number, chapter: number, parts: CardPart[], length: number, isolated: boolean}} Card
 */

export const PART = { OLD: 0, NEW: 1, OUTSIDE: 2 };

// Cards are cut independently of font size and screen, so that numbers of cards stay comparable between devices.
const CARD_LENGTH = 270;
const LONG_VERSE = 400;
const HEADING_STARTS_CARD_AFTER = 110;

/** Cuts a very long verse at the ends of sentences into pieces for several cards. */
export function splitLongVerse(text) {
  if (text.length <= LONG_VERSE) return [text];
  const sentences = text.match(/[^\n.!?;]+[\n.!?;“"]*\s*|\s+/g) || [text];
  const pieces = [''];
  for (const sentence of sentences) {
    if (pieces.at(-1) && pieces.at(-1).length + sentence.length > CARD_LENGTH) pieces.push('');
    pieces[pieces.length - 1] += sentence;
  }
  return pieces.map((piece) => piece.trim()).filter(Boolean);
}

/** @returns {{books: Book[], verses: Verse[], cards: Card[]}} */
export function buildLibrary(source) {
  const books = [];
  const verses = [];
  const cards = [];

  source.forEach(([name, abbr, part, sourceChapters, motifs], bookIndex) => {
    const book = { index: bookIndex, name, abbr, part, motifs, chapters: [], length: 0 };
    book.firstVerse = verses.length;
    book.firstCard = cards.length;

    sourceChapters.forEach((sourceVerses, chapterIndex) => {
      const chapter = { firstVerse: verses.length, firstCard: cards.length };
      let card = null;

      for (const [number, text, verseHeading = ''] of sourceVerses) {
        const verse = verses.length;
        verses.push({ book: bookIndex, chapter: chapterIndex, number, text, length: text.length });
        book.length += text.length;

        const pieces = splitLongVerse(text);
        const isolated = pieces.length > 1; // pieces of a long verse never share a card with other verses
        pieces.forEach((piece, i) => {
          const heading = i ? '' : verseHeading;
          const startsNewCard =
            !card ||
            isolated ||
            card.isolated ||
            card.length + piece.length > CARD_LENGTH ||
            (heading && card.length > HEADING_STARTS_CARD_AFTER);
          if (startsNewCard) {
            card = { book: bookIndex, chapter: chapterIndex, parts: [], length: 0, isolated };
            cards.push(card);
          }
          const isLast = i === pieces.length - 1;
          card.parts.push({ verse, text: piece, heading, number: i ? '' : number, isLast });
          card.length += piece.length;
        });
      }

      chapter.endVerse = verses.length;
      chapter.endCard = cards.length;
      book.chapters.push(chapter);
    });

    book.endVerse = verses.length;
    book.endCard = cards.length;
    books.push(book);
  });
  return { books, verses, cards };
}

export const { books: BOOKS, verses: VERSES, cards: CARDS } = buildLibrary(window.BIBLE);

/** Books outside the Bible (Enoch) never count into the progress of the Bible. */
export const isBiblical = (book) => book.part !== PART.OUTSIDE;

const sum = (numbers) => numbers.reduce((total, n) => total + n, 0);
export const BIBLE_LENGTH = sum(BOOKS.filter(isBiblical).map((book) => book.length));
export const BIBLE_VERSES = sum(BOOKS.filter(isBiblical).map((book) => book.endVerse - book.firstVerse));

/** Length of the text from one verse to another, both included. */
export function textLength(firstVerse, lastVerse) {
  let length = 0;
  for (let verse = firstVerse; verse <= lastVerse; verse++) length += VERSES[verse].length;
  return length;
}

/** The first card that holds (the beginning of) a verse. */
export function cardOfVerse(verse) {
  let low = 0;
  let high = CARDS.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (CARDS[middle].parts.at(-1).verse >= verse) high = middle;
    else low = middle + 1;
  }
  return low;
}

export const firstVerseOf = (card) => CARDS[card].parts[0].verse;

export const chapterOfVerse = (verse) => BOOKS[VERSES[verse].book].chapters[VERSES[verse].chapter];

/** The verse with this number, or the closest one before it: numbers can be missing in the source. */
export function verseByNumber(chapter, number) {
  let verse = chapter.firstVerse;
  while (verse < chapter.endVerse - 1 && parseInt(VERSES[verse + 1].number) <= number) verse++;
  return verse;
}

/** 'Ján 3,16' */
export const verseReference = (verse) => {
  const { book, chapter, number } = VERSES[verse];
  return `${BOOKS[book].name} ${chapter + 1},${number}`;
};

/** 'Ján 3,16–18' */
export function cardReference(card) {
  const first = card.parts[0].verse;
  const lastNumber = VERSES[card.parts.at(-1).verse].number;
  const range = lastNumber === VERSES[first].number ? '' : `–${lastNumber}`;
  return verseReference(first) + range;
}
