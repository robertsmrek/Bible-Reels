/** Search in the text. Returns data; the results are drawn by pages/search-results.js. */
import { STORIES } from '../content/stories.js';
import { TOPICS } from '../content/topics.js';
import { normalize } from '../lib/format.js';
import { groupByKey } from './collections.js';
import { BOOKS, VERSES, verseByNumber } from './library.js';

export const MAX_RESULTS = 60;
const CONTEXT_BEFORE = 50;
const REFERENCE = /^(\d?)\.?\s*([a-z][a-z ]*?)\.?\s*(\d+)?(?:\s*[,.:\s]\s*(\d+))?$/;
const ENOCH_NAMES = /^(kniha)?h?enoch(a|ova)?$/;

// normalized text of the verses, built in small steps so that it never blocks the app
const index = [];
function buildIndex(count) {
  while (index.length < Math.min(count, VERSES.length)) {
    index.push(normalize(VERSES[index.length].text).replace(/\n/g, ' '));
  }
}
export function warmUpSearch() {
  buildIndex(index.length + 1200);
  if (index.length < VERSES.length) setTimeout(warmUpSearch, 60);
}

/**
 * Understands 'Jn 3,16', 'jan 3:16', '1 kor 13', 'enoch'.
 * @returns {null | {verse: number} | {missingChapterOf: Book}}
 */
export function findReference(query) {
  const match = normalize(query).match(REFERENCE);
  if (!match) return null;
  const [, bookNumber, bookName, chapterNumber = '1', verseNumber] = match;
  const key = (bookNumber + bookName.replace(/ /g, '')).replace(ENOCH_NAMES, 'enoch');
  const book =
    BOOKS.find(({ abbr }) => normalize(abbr) === key) ||
    (key.length > 2 && BOOKS.find(({ name }) => normalize(name).replace(/[. ]/g, '').startsWith(key)));
  if (!book) return null;
  const chapter = book.chapters[(+chapterNumber || 1) - 1];
  if (!chapter) return { missingChapterOf: book };
  return { verse: verseNumber ? verseByNumber(chapter, +verseNumber) : chapter.firstVerse };
}

/** Topics and stories whose name has a word starting with the query. */
export function findCollections(query) {
  const wanted = normalize(query);
  if (wanted.length < 3) return [];
  const all = [
    ...TOPICS.map(({ name }, i) => ({ kind: 'topic', index: i, name, label: 'Téma' })),
    ...STORIES.map(({ name, group }, i) => ({
      kind: 'story',
      index: i,
      name,
      label: groupByKey(group).itemName,
    })),
  ];
  return all.filter(({ name }) => {
    const text = normalize(name);
    return text.startsWith(wanted) || text.split(' ').some((word) => word.startsWith(wanted));
  });
}

/** The whole phrase if some verse has it, otherwise verses with all the words. */
export function searchVerses(query) {
  buildIndex(VERSES.length);
  const phrase = normalize(query);
  const words = phrase.split(/\s+/);
  const exact = index.some((text) => text.includes(phrase));
  const key = exact ? phrase : words.reduce((a, b) => (b.length > a.length ? b : a));

  const results = [];
  let total = 0;
  index.forEach((text, verse) => {
    const at = text.indexOf(key);
    if (at < 0 || (!exact && !words.every((word) => text.includes(word)))) return;
    total++;
    if (total > MAX_RESULTS) return;
    // normalizing keeps the length of Slovak text, so the position is valid in the original as well
    const original = VERSES[verse].text;
    const start = Math.max(0, at - CONTEXT_BEFORE);
    results.push({
      verse,
      before: (start ? '…' : '') + original.slice(start, at),
      match: original.slice(at, at + key.length),
      after: original.slice(at + key.length),
    });
  });
  return { total, results };
}
