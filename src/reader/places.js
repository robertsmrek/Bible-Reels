/** Places in the text: the red ribbon, the place left by a jump, and whether a card belongs to the reading place. */
import { CARDS, VERSES, cardOfVerse, firstVerseOf } from '../text/library.js';
import { state } from '../state/state.js';
import { session } from './session.js';

/** After so many cards read at a new place it counts as the place where the user reads. */
const VISIT_LENGTH = 5;
const NEARBY_CARDS = 3;

/** The card on the screen as a storable place. */
export function currentPlace() {
  const verse = firstVerseOf(session.card);
  return { g: verse, q: session.card - cardOfVerse(verse), p: session.mode === 'plan' ? state.planId : '' };
}

export function cardOfPlace(place) {
  const first = cardOfVerse(place.g);
  const card = first + (place.q || 0);
  return CARDS[card]?.parts[0].verse === place.g ? card : first;
}

export const hasBookmark = () => !!state.bookmark && state.bookmark.g >= 0;
/** Card with the ribbon, or -1. */
export const bookmarkCard = () => (hasBookmark() ? cardOfPlace(state.bookmark) : -1);

/** True while the user only looks around at a place he jumped to. */
export const isVisiting = () => !!state.returnTo && state.returnTo.n < VISIT_LENGTH;
/** The place jumped to becomes the reading place at once. */
export const endVisit = () => {
  if (state.returnTo) state.returnTo.n = VISIT_LENGTH;
};
export const canReturn = () => !!state.returnTo && cardOfPlace(state.returnTo) !== session.card;

/** The card belongs to the reading place: the same chapter or a few cards around. */
export function isNearReadingPlace(card) {
  if (state.readingPlace < 0) return false;
  const { book, chapter } = VERSES[state.readingPlace];
  if (CARDS[card].book === book && CARDS[card].chapter === chapter) return true;
  return Math.abs(card - cardOfVerse(state.readingPlace)) <= NEARBY_CARDS;
}
