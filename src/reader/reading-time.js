/** Measures reading: which cards count as read, the time spent and the daily goal. */
import { isoDay } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { isPlaying } from '../playback/player.js';
import { isBookFinished, markRead, readCount, today } from '../state/reading.js';
import { state } from '../state/state.js';
import { markChanged, save } from '../state/sync.js';
import { BIBLE_VERSES, BOOKS, CARDS, firstVerseOf, isBiblical } from '../text/library.js';
import { updateHeader } from './header.js';
import { insertGoalCard, isSettled } from './pager.js';
import { isVisiting } from './places.js';
import { isReadingVisible, session } from './session.js';

// A card counts only after it was on the screen long enough to be read, at up to about 600 words a minute.
const MIN_MS_PER_CHARACTER = 16;
const MIN_MS_PER_CARD = 1500;
/** Without a touch for so long the user is probably not reading. */
const IDLE_AFTER = 90000;
/** A longer gap between two ticks means that the phone was asleep. */
const MAX_TICK = 3000;

let cardShownAt = Date.now();
let isCredited = false;
let lastTouch = Date.now();
let lastTick = Date.now();

/** The daily goal was reached and its card waits for the next moment when nothing moves. */
export const goalCard = { isDue: false };

/** Starts measuring the card that has just appeared. */
export function startCard() {
  cardShownAt = lastTouch = Date.now();
  isCredited = false;
}
/** The reading screen was opened again. */
export const resumeCard = () => (cardShownAt = lastTouch = Date.now());

const timeNeeded = (card) => Math.max(MIN_MS_PER_CARD, CARDS[card].length * MIN_MS_PER_CHARACTER);

/** Marks the verses that end on the current card as read, if it was shown long enough. */
export function creditCard() {
  if (session.card < 0 || session.special || isCredited || !isReadingVisible()) return;
  if (Date.now() - cardShownAt < timeNeeded(session.card)) return;
  isCredited = true;

  const card = CARDS[session.card];
  const book = BOOKS[card.book];
  const wasFinished = isBookFinished(book);
  const versesBefore = readCount.all;
  for (const part of card.parts) if (part.isLast) today().c += markRead(part.verse);
  const newVerses = readCount.all - versesBefore;
  today().v = (today().v || 0) + newVerses;

  session.cardsSinceJump++;
  if (session.mode !== 'collection') {
    if (state.returnTo) state.returnTo.n++;
    // reading one old card again is only a look, two in a row are reading
    const isReallyReading = newVerses > 0 || session.cardsSinceJump > 1;
    if (!isVisiting() && isReallyReading) state.readingPlace = firstVerseOf(session.card);
  }
  save();
  updateHeader();

  if (!wasFinished && isBookFinished(book)) {
    const isWholeBible = isBiblical(book) && readCount.biblical === BIBLE_VERSES;
    toast(isWholeBible ? 'Prečítal si celú Bibliu' : `Dočítaná kniha: ${book.name}`);
  }
}

function onGoalReached() {
  if (session.mode !== 'free') toast('Dnešný cieľ máš splnený');
  else if (state.goalDoneOn !== isoDay()) {
    goalCard.isDue = true;
    if (isSettled()) insertGoalCard();
  }
  save();
}

function tick() {
  const now = Date.now();
  const elapsed = now - lastTick;
  lastTick = now;
  if (!isReadingVisible() || session.card < 0 || elapsed > MAX_TICK || session.special === 'done') {
    cardShownAt += elapsed; // time spent elsewhere does not count for the card
    return;
  }
  if (now - lastTouch < IDLE_AFTER || isPlaying()) {
    const day = today();
    const goal = state.goalMinutes * 60;
    const wasReached = day.s >= goal;
    day.s += elapsed / 1000;
    state.secondsRead += elapsed / 1000;
    markChanged();
    if (!wasReached && day.s >= goal) onGoalReached();
  }
  creditCard();
}

export function initReadingTime() {
  setInterval(tick, 1000);
  addEventListener('pointerdown', () => (lastTouch = Date.now()), { passive: true });
}
