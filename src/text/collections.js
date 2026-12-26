/** Topics and stories of the Discover page: references such as "Gn 6,9-Gn 8,22" turned into verses and cards. */
import { STORIES, STORY_GROUPS } from '../content/stories.js';
import { TOPICS } from '../content/topics.js';
import { BOOKS, CARDS, cardOfVerse, textLength, verseByNumber } from './library.js';

/**
 * @typedef {[number, number]} VerseRange  first and last verse, both included
 * @typedef {{kind: 'topic'|'story', index: number, name: string, ranges: VerseRange[], group?: string,
 *   length?: number}} Collection
 */

/** 'Mt 5,3' -> index of the verse */
export function parseReference(reference) {
  const [, abbr, chapter, number] = reference.trim().match(/^(\S+) (\d+),(\d+)$/);
  return verseByNumber(BOOKS.find((book) => book.abbr === abbr).chapters[chapter - 1], +number);
}

/** 'Gn 6,9-Gn 8,22;Gn 11,1-9' -> [[first, last], [first, last]] */
export function parseRanges(references) {
  return references.split(';').map((part) => {
    const [from, to] = part.split('-');
    const first = parseReference(from);
    if (!to) return [first, first];
    const isFullReference = to.includes(' ');
    return [first, parseReference(isFullReference ? to : from.replace(/\d+$/, to))];
  });
}

const cached = (build) => {
  const cache = new Map();
  return (index) => {
    if (!cache.has(index)) cache.set(index, build(index));
    return cache.get(index);
  };
};

/** @type {(index: number) => Collection} */
export const topicAt = cached((index) => {
  const { name, verses } = TOPICS[index];
  return { kind: 'topic', index, name, ranges: parseRanges(verses) };
});

/** @type {(index: number) => Collection} */
export const storyAt = cached((index) => {
  const { name, verses, group } = STORIES[index];
  const ranges = parseRanges(verses);
  const length = ranges.reduce((sum, [first, last]) => sum + textLength(first, last), 0);
  return { kind: 'story', index, name, group, ranges, length };
});

export const groupByKey = (key) => STORY_GROUPS.find((group) => group.key === key);

/** Indexes of the stories in a group. */
export const storiesInGroup = (key) =>
  STORIES.map((_, index) => index).filter((index) => STORIES[index].group === key);

/** Cards of a collection, each once, in order. */
export function cardsOfCollection(collection) {
  const cards = new Set();
  for (const [first, last] of collection.ranges) {
    let card = cardOfVerse(first);
    for (; card < CARDS.length && CARDS[card].parts[0].verse <= last; card++) cards.add(card);
  }
  return [...cards];
}

export function versesOfCollection(collection) {
  const verses = new Set();
  for (const [first, last] of collection.ranges) for (let v = first; v <= last; v++) verses.add(v);
  return verses;
}
