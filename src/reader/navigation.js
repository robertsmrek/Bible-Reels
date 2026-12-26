/**
 * Moving between places in the text.
 *
 * Rules agreed with the user:
 * - The red ribbon moves only by hand. Going to it always lands on its card, which then becomes the reading place.
 * - Every other jump (search, saved verses, a story) is only a visit. The place left is kept in state.returnTo and a
 *   button leads back to it, until a few cards are read at the new place.
 * - When there is a ribbon, that button leads to the ribbon and the estimated place is only the second choice.
 */
import { STORIES } from '../content/stories.js';
import { isoDay } from '../lib/format.js';
import { stopPlaying } from '../playback/player.js';
import { openPage } from '../pages/router.js';
import { isBookStarted, isCardRead, isCollectionRead, readCount } from '../state/reading.js';
import { newPlanProgress, state } from '../state/state.js';
import { save } from '../state/sync.js';
import { cardsOfCollection, storyAt, versesOfCollection } from '../text/collections.js';
import { BOOKS, CARDS, VERSES, cardOfVerse } from '../text/library.js';
import { PLANS, planSchedule } from '../text/plans.js';
import { showPosition } from './pager.js';
import {
  bookmarkCard,
  cardOfPlace,
  currentPlace,
  endVisit,
  isNearReadingPlace,
  isVisiting,
} from './places.js';
import { FREE_DECK, freePositionOf, session } from './session.js';

// ---------- decks ----------

/** Free reading from a card. An unread book opens with its introduction. */
export function readFreely(card) {
  session.mode = 'free';
  session.isReadingAhead = false;
  session.deck = FREE_DECK;
  const book = BOOKS[CARDS[card].book];
  const withIntro = card === book.firstCard && !isBookStarted(book);
  showPosition(freePositionOf(card) - (withIntro ? 1 : 0));
}

/** The portion of the current day of the plan. */
export function readPlan() {
  const id = state.planId;
  if (!PLANS[id]) return openPage('plans');
  const progress = (state.planProgress[id] ||= newPlanProgress());
  session.mode = 'plan';
  session.planDay = progress.day;

  const isFinished = progress.day >= PLANS[id].days;
  const isDoneToday = progress.on === isoDay() && !session.isReadingAhead;
  session.deck = [];
  if (!isFinished && !isDoneToday) {
    for (const { book, chapter } of planSchedule(id)[progress.day]) {
      if (chapter === 0) session.deck.push({ kind: 'intro', book });
      const { firstCard, endCard } = BOOKS[book].chapters[chapter];
      for (let card = firstCard; card < endCard; card++) session.deck.push(card);
    }
  }
  const position = session.deck.indexOf(cardOfVerse(progress.at));
  session.deck.push({ kind: 'done' });
  showPosition(Math.max(0, position));
}

/** A topic or a story. It does not move the reading place, the plan or the ribbon. */
export function readCollection(collection, position = 0) {
  stopPlaying();
  rememberPlaceLeft();
  session.cardsSinceJump = 0;
  collection.verses ||= versesOfCollection(collection);
  session.collection = collection;
  session.mode = 'collection';
  session.isReadingAhead = false;
  session.deck = [...cardsOfCollection(collection), { kind: 'end' }];
  openPage('home');
  showPosition(position);
  save();
}

/** A random story, preferably one that has not been read yet. */
export function readRandomStory() {
  const stories = STORIES.map((_, i) => i).filter((i) => STORIES[i].group !== 'people');
  const unread = stories.filter((i) => !isCollectionRead(storyAt(i)));
  const choice = unread.length ? unread : stories;
  readCollection(storyAt(choice[Math.floor(Math.random() * choice.length)]));
}

/** Card for free reading: where it was left, or the real reading place if only a read card was left open. */
export function freeReadingCard() {
  const card = cardOfVerse(state.verse);
  const bookmark = bookmarkCard();
  if (card === bookmark || state.readingPlace < 0) return card;
  const isOnlyLooking = !isVisiting() && !isNearReadingPlace(card) && isCardRead(card);
  if (!isOnlyLooking) return card;
  return bookmark >= 0 ? bookmark : cardOfVerse(state.readingPlace);
}

/** After the start: a new day begins with the plan, free reading left today opens again where it was left. */
export function resumeReading() {
  const progress = state.planProgress[state.planId];
  const today = isoDay();
  const hasPortion =
    state.planId && !(progress && (progress.on === today || progress.day >= PLANS[state.planId].days));
  if (hasPortion && state.freeReadingDay !== today) readPlan();
  else readFreely(freeReadingCard());
}

// ---------- jumps ----------

/** Remembers the place the user is leaving, unless he is already on a visit. */
function rememberPlaceLeft() {
  if (!readCount.all || session.mode === 'collection' || isVisiting() || session.card < 0) return;
  const isReadingHere =
    state.readingPlace < 0 ||
    session.mode === 'plan' ||
    isNearReadingPlace(session.card) ||
    session.card === bookmarkCard();
  state.returnTo = isReadingHere
    ? { ...currentPlace(), a: session.isReadingAhead, n: 0 }
    : { g: state.readingPlace, q: 0, p: '', a: false, n: 0 };
}

/** Shows a place; in the plan it was left in, if that day is still open. */
function showPlace(place, isReadingAhead) {
  const card = cardOfPlace(place);
  const { book, chapter } = VERSES[place.g];
  const progress = state.planProgress[place.p];
  const portion = place.p && place.p === state.planId && progress && planSchedule(place.p)[progress.day];
  const isDayOpen = portion && (progress.on !== isoDay() || isReadingAhead);

  if (isDayOpen && portion.some((item) => item.book === book && item.chapter === chapter)) {
    progress.at = place.g;
    session.isReadingAhead = !!isReadingAhead;
    readPlan();
    const position = session.deck.indexOf(card);
    if (position >= 0 && position !== session.position && card !== session.card) showPosition(position);
    return;
  }
  readFreely(card);
  if (session.card !== card) showPosition(freePositionOf(card));
}

/**
 * Jumps to a verse or a place.
 * @param {number|import('../state/state.js').Place} target
 * @param {'visit'|'chapter'|'continue'|'bookmark'} reason
 *   visit: a saved or found verse; chapter: picked in the library; continue: go on reading there; bookmark: the ribbon
 */
export function jumpTo(target, reason = 'visit') {
  stopPlaying();
  const place = typeof target === 'number' ? { g: target, q: 0, p: '' } : target;
  const card = cardOfPlace(place);

  if (!readCount.all && reason !== 'bookmark') state.returnTo = null;
  else rememberPlaceLeft();
  if (reason === 'continue' || reason === 'bookmark') state.readingPlace = place.g;
  if (reason === 'bookmark') endVisit(); // no button that would lead away from the ribbon

  if (state.returnTo) {
    const distance = Math.abs(cardOfPlace(state.returnTo) - card);
    const staysInPlace =
      distance === 0 ||
      reason === 'continue' ||
      (reason === 'chapter' && isNearReadingPlace(card)) ||
      (reason !== 'bookmark' && distance <= 1);
    if (staysInPlace) state.returnTo = null;
  }

  session.cardsSinceJump = 0;
  openPage('home');
  showPlace(place, false);
  save();
}

export function goToBookmark() {
  jumpTo(state.bookmark, 'bookmark');
  if (session.special === 'intro') showPosition(session.position + 1);
}

/** Back to the place left by the last jump. */
export function goBack() {
  const place = state.returnTo;
  if (!place) return;
  state.returnTo = null;
  state.readingPlace = place.g;
  session.cardsSinceJump = 0;
  stopPlaying();
  openPage('home');
  showPlace(place, place.a);
  save();
}
