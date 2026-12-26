/** Discover: the verse of the day, topics, stories, books outside the Bible and plans. */
import { STORIES } from '../content/stories.js';
import { TOPICS } from '../content/topics.js';
import { daysBetween, escapeHtml, formatPercent, formatReadingTime, isoDay, oneLine } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { session } from '../reader/session.js';
import { bookPercent, isBookStarted, isCollectionRead } from '../state/reading.js';
import { state } from '../state/state.js';
import { groupByKey, storiesInGroup, storyAt, topicAt } from '../text/collections.js';
import { BOOKS, VERSES, isBiblical, textLength, verseReference } from '../text/library.js';
import { PLANS, dailyLength } from '../text/plans.js';
import { drawTiles, motifPicture, subpageTitle, versePicture } from './parts.js';

const MAX_DAY_VERSE_LENGTH = 250;
const DAY_VERSE_EPOCH = '2026-01-01';

// Seeds of the pictures. Different numbers for topics, stories and books, so that no two tiles look the same.
const topicSeed = (index) => index + 200;
const storySeed = (index) => index + 1;
const OUTSIDE_BOOK_SEED = 300;

/** The same for everyone on a given day: a short verse of some topic that ends as a whole sentence. */
export function verseOfTheDay() {
  const candidates = TOPICS.flatMap((_, index) => topicAt(index).ranges).filter(
    ([first, last]) =>
      /[.!?][“”]?$/.test(VERSES[last].text.trim()) && textLength(first, last) <= MAX_DAY_VERSE_LENGTH,
  );
  const day = Math.floor(daysBetween(DAY_VERSE_EPOCH, isoDay()));
  const index = (((day * 37) % candidates.length) + candidates.length) % candidates.length;
  return candidates[index];
}

function dayVerseHtml() {
  const [first, last] = verseOfTheDay();
  const text = VERSES.slice(first, last + 1).map((verse) => oneLine(verse.text));
  const end = last > first ? `–${escapeHtml(VERSES[last].number)}` : '';
  return `<button class="tile day" data-visit="${first}" ${versePicture(VERSES[first])}><small>Verš na dnes</small>
    <p>${escapeHtml(text.join(' '))}</p><b>${escapeHtml(verseReference(first))}${end}</b></button>`;
}

function topicsHtml(kind) {
  const tiles = TOPICS.map((topic, index) =>
    topic.kind === kind
      ? `<button class="tile" data-topic="${index}" ${motifPicture(topic.picture, topicSeed(index))}><b>${topic.name}</b></button>`
      : '',
  );
  return `<div class="carousel two-rows">${tiles.join('')}</div>`;
}

const storyPicture = ({ index }) => motifPicture(STORIES[index].picture, storySeed(index));

function groupHtml(key) {
  const stories = storiesInGroup(key).map(storyAt);
  const read = stories.filter(isCollectionRead).length;
  const tiles = stories.map(
    (story) =>
      `<button class="tile poster" data-story="${story.index}" ${storyPicture(story)}>${isCollectionRead(story) ? ICONS.check : ''}<b>${escapeHtml(story.name)}</b><small>${formatReadingTime(story.length)}</small></button>`,
  );
  const count = read ? `${read} z ${stories.length}` : `Všetky (${stories.length})`;
  return `<div class="section-head"><h4>${groupByKey(key).title}</h4><button data-group="${key}">${count}${ICONS.chevron}</button></div>
    <div class="carousel">${tiles.join('')}</div>`;
}

function outsideBooksHtml() {
  const books = BOOKS.filter((book) => !isBiblical(book)).map((book) => {
    const progress = isBookStarted(book) ? `, ${formatPercent(bookPercent(book))}` : '';
    return `<button class="story" data-book="${book.index}"><span class="tile" ${motifPicture('hviezdy', OUTSIDE_BOOK_SEED)}></span><span><b>Kniha Enocha</b><small>Starý židovský apokryf, ${book.chapters.length} kapitol${progress}</small></span>${ICONS.chevron}</button>`;
  });
  return books.join('');
}

function plansHtml() {
  const cards = Object.entries(PLANS).map(([id, plan]) => {
    const daysRead = state.planProgress[id]?.day || 0;
    const isCurrent = state.planId === id;
    let status = `Asi ${formatReadingTime(dailyLength(id))} denne`;
    if (isCurrent) status = `Čítaš, deň ${Math.min(plan.days, daysRead + 1)}`;
    else if (daysRead) status = `Prečítané dni: ${daysRead}`;
    return `<button class="plan-card ${isCurrent ? 'on' : ''}" data-plans><b>${plan.name}</b><span>${status}</span></button>`;
  });
  return `<div class="carousel">${cards.join('')}</div>`;
}

export const discoverHtml = () => `${dayVerseHtml()}
  <div class="list block"><button data-surprise>${ICONS.dice}<span>Prekvap ma</span><em>Niečo, čo si ešte nečítal</em></button></div>
  <h4>Čo práve prežívaš</h4>${topicsHtml('feeling')}
  ${['old-testament', 'life-of-jesus', 'parables'].map(groupHtml).join('')}
  <h4>O čom chceš čítať</h4>${topicsHtml('theme')}
  ${['miracles', 'people', 'famous-places', 'early-church'].map(groupHtml).join('')}
  <h4>Mimo Biblie</h4>${outsideBooksHtml()}
  <h4>Plány čítania</h4>${plansHtml()}`;

/** All stories of one group; which one is in session.storyGroup, so that a story can lead back here. */
export const groupPage = {
  tab: 'library',
  parent: 'library',
  html() {
    const stories = storiesInGroup(session.storyGroup).map(storyAt);
    const rows = stories.map(
      (story) =>
        `<button class="story" data-story="${story.index}"><span class="tile" ${storyPicture(story)}></span><span><b>${escapeHtml(story.name)}</b><small>${escapeHtml(verseReference(story.ranges[0][0]))}, ${formatReadingTime(story.length)}</small></span>${isCollectionRead(story) ? ICONS.check : ICONS.chevron}</button>`,
    );
    return `${subpageTitle(groupByKey(session.storyGroup).title, 'library', 'Späť na Objav')}
      <p class="lead">Prečítané ${stories.filter(isCollectionRead).length} z ${stories.length}</p>${rows.join('')}`;
  },
  onOpen: () => setTimeout(drawTiles, 0),
};
