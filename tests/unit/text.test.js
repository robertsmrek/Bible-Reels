import './setup.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const library = await import('../../src/text/library.js');
const plans = await import('../../src/text/plans.js');
const search = await import('../../src/text/search.js');
const { BOOKS, CARDS, VERSES } = library;

test('every verse is on the cards exactly once and in order', () => {
  const ends = CARDS.flatMap((card) => card.parts.filter((part) => part.isLast).map((part) => part.verse));
  assert.deepEqual(ends, [...VERSES.keys()]);
});

test('a long verse has its own cards and only the first one has the number', () => {
  const long = BOOKS[0].chapters[1].firstVerse;
  const cards = CARDS.filter((card) => card.parts.some((part) => part.verse === long));
  assert.ok(cards.length > 1);
  assert.ok(cards.every((card) => card.parts.length === 1));
  assert.deepEqual(
    cards.map((card) => card.parts[0].number !== ''),
    cards.map((_, i) => i === 0),
  );
});

test('cardOfVerse finds the first card with the verse', () => {
  for (const verse of VERSES.keys()) {
    const expected = CARDS.findIndex((card) => card.parts.some((part) => part.verse === verse));
    assert.equal(library.cardOfVerse(verse), expected);
  }
});

test('a missing number leads to the closest verse before it', () => {
  const chapter = BOOKS[0].chapters[1];
  assert.equal(library.verseByNumber(chapter, 2), chapter.firstVerse);
  assert.equal(library.verseByNumber(chapter, 3), chapter.firstVerse + 1);
});

test('books outside the Bible do not count', () => {
  assert.equal(library.BIBLE_VERSES, VERSES.length - 2);
});

test('a plan has every chapter once and no empty day when there are enough chapters', () => {
  const chapters = Array.from({ length: 40 }, (_, chapter) => ({
    book: 0,
    chapter,
    length: 1 + (chapter % 7) * 100,
  }));
  const days = Array.from({ length: 31 }, () => []);
  plans.spreadOverDays(chapters, days);
  assert.deepEqual(days.flat(), chapters);
  assert.ok(days.every((day) => day.length));
});

test('chapters are described as ranges', () => {
  const chapters = [0, 1].map((chapter) => ({ book: 0, chapter }));
  assert.equal(plans.describeChapters([...chapters, { book: 1, chapter: 0 }]), 'Genezis 1–2, Žalmy 1');
});

test('references in several notations', () => {
  const find = (query) => {
    const result = search.findReference(query);
    return result?.verse === undefined ? result : library.verseReference(result.verse);
  };
  assert.equal(find('Jn 1,3'), 'Ján 1,3');
  assert.equal(find('jan 1:3'), 'Ján 1,3');
  assert.equal(find('Ž 2'), 'Žalmy 2,1');
  assert.equal(find('mt2,4'), 'Matúš 2,4');
  assert.equal(find('kniha Enocha'), 'Enoch 1,1');
  assert.equal(find('Henoch 1,2'), 'Enoch 1,2');
  assert.equal(find('nezmysel'), null);
  assert.equal(find('Mk 9').missingChapterOf.name, 'Marek');
});

test('search marks the found words', () => {
  const { total, results } = search.searchVerses('miloval SVET');
  assert.equal(total, 3);
  assert.equal(results[0].match, 'miloval svet');
  assert.equal(results[0].before, 'Lebo Boh tak ');
});
