/** Reading plans: which chapters belong to which day. */
import { BOOKS, PART, textLength } from './library.js';

/** @typedef {{book: number, chapter: number, length: number}} PlanChapter */

const PSALMS = BOOKS.findIndex((book) => book.abbr === 'Ž');
const PROVERBS = PSALMS + 1;
const MATTHEW = BOOKS.findIndex((book) => book.part === PART.NEW);

/** @returns {PlanChapter[]} */
const chaptersOf = (filter) =>
  BOOKS.filter(filter).flatMap((book) =>
    book.chapters.map(({ firstVerse, endVerse }, chapter) => ({
      book: book.index,
      chapter,
      length: textLength(firstVerse, endVerse - 1),
    })),
  );

/** Each day takes a part of every track. The keys are stored in saved progress. */
export const PLANS = {
  rok: {
    name: 'Celá Biblia za rok',
    days: 365,
    about: 'Každý deň kúsok Starého zákona, k tomu žalm alebo Nový zákon.',
    tracks: () => [
      chaptersOf((book) => book.part === PART.OLD && book.index !== PSALMS),
      chaptersOf((book) => book.index === PSALMS),
      chaptersOf((book) => book.part === PART.NEW),
    ],
  },
  evanjelia: {
    name: 'Evanjeliá za 30 dní',
    days: 30,
    about: 'Matúš, Marek, Lukáš a Ján. Najlepší začiatok.',
    tracks: () => [chaptersOf((book) => book.index >= MATTHEW && book.index < MATTHEW + 4)],
  },
  nz: {
    name: 'Nový zákon za 90 dní',
    days: 90,
    about: 'Od Matúša po Zjavenie.',
    tracks: () => [chaptersOf((book) => book.part === PART.NEW)],
  },
  zalmy: {
    name: 'Žalmy za 60 dní',
    days: 60,
    about: 'Dva až tri žalmy denne.',
    tracks: () => [chaptersOf((book) => book.index === PSALMS)],
  },
  prislovia: {
    name: 'Príslovia na mesiac',
    days: 31,
    about: 'Každý deň jedna kapitola.',
    tracks: () => [chaptersOf((book) => book.index === PROVERBS)],
  },
};

/** Adds the chapters of one track to the days, balanced by the length of the text. */
export function spreadOverDays(chapters, days) {
  const lastDay = days.length - 1;
  const total = chapters.reduce((sum, chapter) => sum + chapter.length, 0);
  let done = 0;

  if (chapters.length < days.length) {
    for (const chapter of chapters) {
      const middle = (done + chapter.length / 2) / total;
      days[Math.min(lastDay, Math.floor(middle * days.length))].push(chapter);
      done += chapter.length;
    }
    return;
  }

  // Enough chapters for every day: no day may stay empty.
  let day = 0;
  chapters.forEach((chapter, i) => {
    const dayHasChapter = days[day].includes(chapters[i - 1]);
    const chaptersLeft = chapters.length - i;
    const mustMoveOn = chaptersLeft <= lastDay - day;
    const dayIsFull = done + chapter.length / 2 > (total * (day + 1)) / days.length;
    if (dayHasChapter && day < lastDay && (mustMoveOn || dayIsFull)) day++;
    days[day].push(chapter);
    done += chapter.length;
  });
}

const schedules = new Map();
/** @returns {PlanChapter[][]} chapters for each day of the plan */
export function planSchedule(id) {
  if (!schedules.has(id)) {
    const days = Array.from({ length: PLANS[id].days }, () => []);
    for (const track of PLANS[id].tracks()) spreadOverDays(track, days);
    schedules.set(id, days);
  }
  return schedules.get(id);
}

/** Average length of the text for one day. */
export const dailyLength = (id) =>
  planSchedule(id)
    .flat()
    .reduce((sum, chapter) => sum + chapter.length, 0) / PLANS[id].days;

/** 'Genezis 1–3, Žalmy 1' */
export function describeChapters(chapters) {
  const ranges = [];
  for (const { book, chapter } of chapters) {
    const range = ranges.at(-1);
    if (range && range.book === book && range.last === chapter - 1) range.last = chapter;
    else ranges.push({ book, first: chapter, last: chapter });
  }
  return ranges
    .map(({ book, first, last }) => `${BOOKS[book].name} ${first + 1}${last > first ? `–${last + 1}` : ''}`)
    .join(', ');
}
