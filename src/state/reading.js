/** Which verses have been read, and the percentages and statistics that follow from it. */
import { isoDay } from '../lib/format.js';
import { BOOKS, CARDS, VERSES, isBiblical } from '../text/library.js';
import { state } from './state.js';

const readFlags = new Uint8Array(VERSES.length);
const readLengths = BOOKS.map(() => 0);
/** Numbers of read verses. */
export const readCount = { all: 0, biblical: 0 };

export const isRead = (verse) => readFlags[verse] === 1;

/** Marks a verse as read. Returns the number of newly read characters. */
export function markRead(verse) {
  if (readFlags[verse]) return 0;
  const { book, length } = VERSES[verse];
  readFlags[verse] = 1;
  readLengths[book] += length;
  readCount.all++;
  if (isBiblical(BOOKS[book])) readCount.biblical++;
  return length;
}

/** Runs of read verses as [first, last]. */
export function readRanges() {
  const ranges = [];
  for (let verse = 0; verse < VERSES.length; verse++) {
    if (!readFlags[verse]) continue;
    const first = verse;
    while (readFlags[verse + 1]) verse++;
    ranges.push([first, verse]);
  }
  return ranges;
}

export function isRangeRead([first, last]) {
  for (let verse = first; verse <= last; verse++) if (!readFlags[verse]) return false;
  return true;
}
export const isCollectionRead = (collection) => collection.ranges.every(isRangeRead);

/** A card is read when all verses ending on it are read. */
export const isCardRead = (card) => CARDS[card].parts.every((part) => !part.isLast || readFlags[part.verse]);

// ---------- percentages ----------

export const isBookFinished = (book) => readLengths[book.index] === book.length;
export const isBookStarted = (book) => readLengths[book.index] > 0;
export const bookPercent = (book) => (100 * readLengths[book.index]) / book.length;

function percentOf(books) {
  let read = 0;
  let length = 0;
  for (const book of books) {
    read += readLengths[book.index];
    length += book.length;
  }
  return (100 * read) / length;
}
export const biblePercent = () => percentOf(BOOKS.filter(isBiblical));
export const partPercent = (part) => percentOf(BOOKS.filter((book) => book.part === part));

/** 0 to 1; exactly 1 only when the whole chapter is read. */
export function chapterShare({ firstVerse, endVerse }) {
  let read = 0;
  let length = 0;
  for (let verse = firstVerse; verse < endVerse; verse++) {
    length += VERSES[verse].length;
    if (readFlags[verse]) read += VERSES[verse].length;
  }
  return read === length ? 1 : read / length;
}

// ---------- days ----------

/** Statistics of today; creates the record. */
export const today = () => (state.days[isoDay()] ||= { c: 0, s: 0, n: 0 });

/** Days in a row with some reading. One missed day does not break the streak, two in a row do. */
export function streak() {
  const date = new Date();
  const wasRead = () => state.days[isoDay(date)]?.c > 0;
  if (!wasRead()) date.setDate(date.getDate() - 1); // today can still be read
  let days = 0;
  let missed = 0;
  for (;;) {
    if (wasRead()) {
      days++;
      missed = 0;
    } else {
      missed++;
      if (missed > 1 || !days) return days;
    }
    date.setDate(date.getDate() - 1);
  }
}
