/**
 * Shows the cards of the deck and turns them.
 *
 * It does not use native scrolling on purpose. Safari keeps the index of the snapped card, so adding and removing
 * cards during native snap scrolling made it run on by itself. Here one swipe moves exactly one card.
 *
 * Only a few cards around the current one exist in the DOM. They have fixed places on a track, and turning a card
 * moves the track.
 */
import { feed, home, isTyping, track } from '../lib/dom.js';
import { isoDay } from '../lib/format.js';
import { prefersReducedMotion } from '../lib/motion.js';
import { onCardSettled, stopPlaying } from '../playback/player.js';
import { today } from '../state/reading.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { BOOKS, CARDS, firstVerseOf } from '../text/library.js';
import { cardHtml, doneHtml, isOpeningCard } from './card-html.js';
import { updateHeader } from './header.js';
import { addPicture, releaseCanvas, scheduleBackdrops, startMovement } from './pictures.js';
import { isVisiting } from './places.js';
import { creditCard, goalCard, startCard } from './reading-time.js';
import { cardAt, clampPosition, isTextAt, lastPosition, session, unreadCardsInDeck } from './session.js';

/** @typedef {{element: HTMLElement, draw?: (time: number) => void, time?: number, hasBackdrop?: boolean}} CardView */

/** @type {Map<number, CardView>} position in the deck -> card in the DOM */
export const liveCards = new Map();
export let cardHeight = 0;
/** The position where the track last came to rest. */
export let settledPosition = -1;
/** Position with the coordinate 0 on the track. */
let origin = 0;
let restTimer = 0;

const KEEP_BEFORE = 3;
const KEEP_AFTER = 4;
const RENDER_BEFORE = 2;
const RENDER_AFTER = 3;
/** The track is moved back to zero after so many cards, because huge offsets lose precision. */
const MAX_TRACK_LENGTH = 40;
/** A day of a plan is finished when at most this share of its cards was only skipped through. */
const TOLERATED_UNREAD = 0.1;

const MIN_FONT_SIZE = 13;

// ---------- cards in the DOM ----------

/** @returns {CardView} */
function createCard(position) {
  const isText = isTextAt(position);
  const element = document.createElement('article');
  element.className = isText ? 'card' : `card ${session.deck[position].kind}`;
  element.innerHTML = `<div class="txt">${cardHtml(position)}</div>`;

  if (session.mode === 'collection' && session.collection.kind === 'topic') {
    for (const verse of element.querySelectorAll('p[data-verse]')) {
      verse.classList.toggle('dim', !session.collection.verses.has(+verse.dataset.verse));
    }
  }

  const view = { element };
  if (isOpeningCard(position) && state.pictures !== 'off') {
    const { book, chapter } = CARDS[cardAt(position)];
    element.classList.add('open');
    addPicture(view, book, chapter);
  }
  return view;
}

function removeCard(position) {
  const { element } = liveCards.get(position);
  releaseCanvas(element.querySelector('canvas'));
  element.remove();
  liveCards.delete(position);
}

function placeCard(position) {
  const { style } = liveCards.get(position).element;
  style.top = `${(position - origin) * cardHeight}px`;
  style.height = `${cardHeight}px`;
}

/** Finds the largest font with which the text fits; short verses are shown larger. */
function fitText(position) {
  const text = liveCards.get(position).element.querySelector('.txt');
  const length = isTextAt(position) ? CARDS[session.deck[position]].length : 200;
  const fits = (size) => {
    text.style.setProperty('--cfs', `${size}px`);
    return text.scrollHeight <= text.clientHeight + 1;
  };
  let high = state.fontSize + (length < 110 ? 6 : length < 170 ? 3 : 0);
  if (fits(high)) return;
  let low = MIN_FONT_SIZE;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (fits(middle)) low = middle;
    else high = middle - 1;
  }
  fits(low);
}

/** Creates the missing cards around the current one and removes the distant ones. */
function renderAround() {
  const { position } = session;
  for (const live of [...liveCards.keys()]) {
    if (live < position - KEEP_BEFORE || live > position + KEEP_AFTER) removeCard(live);
  }
  for (let i = clampPosition(position - RENDER_BEFORE); i <= clampPosition(position + RENDER_AFTER); i++) {
    if (liveCards.has(i)) continue;
    const view = createCard(i);
    liveCards.set(i, view);
    placeCard(i);
    track.append(view.element);
    fitText(i);
  }
}

// ---------- the track ----------

export function moveTrack(position, ms) {
  track.style.transition = ms ? `transform ${ms}ms cubic-bezier(.22,.8,.26,1)` : 'none';
  track.style.transform = `translate3d(0,${-(position - origin) * cardHeight}px,0)`;
}

/** Where the track is at this moment, also in the middle of a turn. */
export function visiblePosition() {
  const { transform } = getComputedStyle(track);
  const offset = transform === 'none' ? 0 : new DOMMatrix(transform).m42;
  return origin - offset / cardHeight;
}

export const cancelRest = () => clearTimeout(restTimer);

/** Shows a place in the deck at once, without turning. Also used to draw everything again. */
export function showPosition(position) {
  cardHeight = feed.clientHeight;
  if (!cardHeight) return; // the reading screen is hidden; onFeedResized() calls it again
  position = clampPosition(position);
  cancelRest();
  session.isFingerDown = false;
  origin = position;
  home.classList.toggle('jumped', isVisiting()); // room for the way back above the text
  for (const live of [...liveCards.keys()]) removeCard(live);
  session.position = settledPosition = position;
  moveTrack(position, 0);
  enterCard();
  renderAround();
  scheduleBackdrops();
  startMovement();
}

export function redraw() {
  if (session.position >= 0) showPosition(session.position);
}

/** The only place that turns to another card. */
export function turnTo(position, ms = 300) {
  position = clampPosition(position);
  if (prefersReducedMotion()) ms = 0;
  if (position !== session.position) {
    creditCard();
    session.position = position;
    state.cardsTurned++;
    today().n++;
    save();
    const neighbours = [position - 1, position, position + 1];
    if (neighbours.some((i) => i >= 0 && i <= lastPosition() && !liveCards.has(i))) renderAround();
    enterCard();
  }
  moveTrack(session.position, ms);
  cancelRest();
  restTimer = setTimeout(settle, ms + 40);
}
export const turnBy = (step) => turnTo(session.position + step);

/** The turn is over. Slow work waits for this moment. */
function settle() {
  if (session.isFingerDown) return;
  const hasMoved = settledPosition !== session.position;
  settledPosition = session.position;
  if (Math.abs(session.position - origin) > MAX_TRACK_LENGTH) {
    origin = session.position;
    for (const live of liveCards.keys()) placeCard(live);
    moveTrack(session.position, 0);
  }
  if (goalCard.isDue) insertGoalCard();
  renderAround();
  onCardSettled(hasMoved);
  scheduleBackdrops();
  startMovement();
}
export const isSettled = () => !session.isFingerDown && settledPosition === session.position;

// ---------- entering a card ----------

/** Remembers the new card as the current place and updates everything that depends on it. */
function enterCard() {
  const item = session.deck[session.position];
  session.special = isTextAt(session.position) ? '' : item.kind;
  session.card = cardAt(session.position);
  rememberPlace();
  if (session.special === 'done') enterDoneCard();
  startCard();
  updateHeader();
}

function rememberPlace() {
  const verse = firstVerseOf(session.card);
  if (session.mode === 'collection') return;
  state.freeReadingDay = session.mode === 'free' ? isoDay() : '';
  if (session.mode === 'free') {
    state.verse = verse;
    if (!isVisiting()) state.lastByPart[BOOKS[CARDS[session.card].book].part] = verse;
  } else if (!session.special) {
    state.planProgress[state.planId].at = verse;
  }
}

function enterDoneCard() {
  stopPlaying();
  if (session.mode === 'plan' && session.deck.length > 1) finishPlanDay();
  const view = liveCards.get(session.position);
  if (!view) return;
  view.element.querySelector('.txt').innerHTML = doneHtml(); // it was drawn before the last card was read
  fitText(session.position);
}

function finishPlanDay() {
  const progress = state.planProgress[state.planId];
  const isAlreadyFinished = progress.day !== session.planDay;
  const portion = session.deck.length - 1; // without the done card
  if (isAlreadyFinished || unreadCardsInDeck().length > portion * TOLERATED_UNREAD) return;
  progress.day++;
  progress.on = isoDay();
  progress.at = 0;
  session.isReadingAhead = false;
  save();
}

/** The daily goal in free reading: its card comes right after the one on the screen. */
export function insertGoalCard() {
  goalCard.isDue = false;
  if (session.mode !== 'free' || session.special) return;
  state.goalDoneOn = isoDay();
  session.deck = [...session.deck]; // FREE_DECK itself must stay as it is
  session.deck.splice(session.position + 1, 0, { kind: 'done' });
  for (const live of [...liveCards.keys()]) if (live > session.position) removeCard(live);
  renderAround();
  scheduleBackdrops();
  save();
}

// ---------- size of the screen ----------

let onFirstSize = () => {};

export function onFeedResized() {
  if (isTyping()) return; // the keyboard, not a new size
  if (!session.isStarted || !feed.clientHeight || feed.clientHeight === cardHeight) return;
  if (session.position < 0) onFirstSize();
  else redraw();
}

/** @param {() => void} start shows the first card when the screen gets its size only after the start */
export function initPager(start) {
  onFirstSize = start;
  if (window.ResizeObserver) new ResizeObserver(onFeedResized).observe(feed);
  else addEventListener('resize', onFeedResized);
}
