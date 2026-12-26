/**
 * What is on the reading screen right now. Nothing here is saved.
 *
 * The deck is what the user swipes through. A number is a card of text (index into CARDS), an object is a special
 * card: {kind: 'intro', book}, {kind: 'done'} after the daily portion, {kind: 'end'} after a topic or a story.
 */
import { sheet } from '../lib/dom.js';
import { BOOKS, CARDS, cardOfVerse } from '../text/library.js';
import { state } from '../state/state.js';
import { isCardRead } from '../state/reading.js';

/** @typedef {number | {kind: 'intro'|'done'|'end', book?: number}} DeckItem */

export const session = {
  /** Name of the open page, see pages/router.js. */
  page: 'home',
  /** free = the whole text, plan = the portion of a day, collection = a topic or a story */
  mode: 'free',
  /** @type {DeckItem[]} */
  deck: [],
  /** Place in the deck; -1 before the first card is shown. */
  position: -1,
  /** Card of text on the screen, or the one a special card belongs to. */
  card: -1,
  /** Kind of the special card on the screen, '' for text. */
  special: '',
  /** Day of the plan in the deck, from 0. */
  planDay: 0,
  /** The user went on to the next day of the plan today. */
  isReadingAhead: false,
  /** @type {import('../text/collections.js').Collection|null} */
  collection: null,
  /** Cards read since the last jump. */
  cardsSinceJump: 0,
  /** Group of stories open on the Discover page, '' when a story was opened from elsewhere. */
  storyGroup: '',
  pageBeforePlans: 'progress',
  isFingerDown: false,
  isStarted: false,
};

export const isTextAt = (position) => typeof session.deck[position] === 'number';

/** Card of text for a place in the deck; for a special card the one it belongs to. */
export function cardAt(position) {
  const item = session.deck[position];
  if (typeof item === 'number') return item;
  if (item?.kind === 'intro') return BOOKS[item.book].firstCard;
  for (let i = position - 1; i >= 0; i--) if (isTextAt(i)) return session.deck[i];
  return cardOfVerse(state.verse);
}

export const textCardsInDeck = () => session.deck.filter((item) => typeof item === 'number');
export const unreadCardsInDeck = () => textCardsInDeck().filter((card) => !isCardRead(card));
export const lastPosition = () => session.deck.length - 1;
export const clampPosition = (position) => Math.max(0, Math.min(lastPosition(), position));

/** The deck of free reading: every book with its introduction. */
export const FREE_DECK = BOOKS.flatMap((book) => [
  { kind: 'intro', book: book.index },
  ...Array.from({ length: book.endCard - book.firstCard }, (_, i) => book.firstCard + i),
]);
export const freePositionOf = (card) => card + CARDS[card].book + 1;

/** True when the user is really looking at a card: not at another page, a panel or another app. */
export const isReadingVisible = () => session.page === 'home' && !document.hidden && sheet.hidden;
