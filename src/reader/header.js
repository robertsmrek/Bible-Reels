/** The line under the text: where the user is and how much is read. */
import { $ } from '../lib/dom.js';
import { formatPercent } from '../lib/format.js';
import { isHearted } from '../state/notes.js';
import { biblePercent, bookPercent } from '../state/reading.js';
import { state } from '../state/state.js';
import { BOOKS, CARDS, firstVerseOf, isBiblical } from '../text/library.js';
import { PLANS } from '../text/plans.js';
import { updateBookmark } from './bookmark.js';
import { session, textCardsInDeck } from './session.js';

function pageDescription(book, chapter) {
  if (session.mode === 'free') {
    const page = session.card - chapter.firstCard + 1;
    const pages = chapter.endCard - chapter.firstCard;
    const progress = isBiblical(book)
      ? `Biblia ${formatPercent(biblePercent())}`
      : `kniha ${formatPercent(bookPercent(book))}`;
    return `Strana ${page} z ${pages}, ${progress}`;
  }
  const cards = textCardsInDeck();
  const position = `${cards.indexOf(session.card) + 1} z ${cards.length}`;
  if (session.mode === 'collection') return `${session.collection.name}, ${position}`;
  return `Strana ${position}, deň ${session.planDay + 1} z ${PLANS[state.planId].days}`;
}

/** Call after anything shown here has changed: the card, the read verses, the heart or the bookmark. */
export function updateHeader() {
  if (session.card < 0) return;
  const card = CARDS[session.card];
  const book = BOOKS[card.book];
  $('#where').textContent = `${book.name} ${card.chapter + 1}`;
  $('#ref').textContent = pageDescription(book, book.chapters[card.chapter]);
  $('#ava b').textContent = book.abbr;
  $('#ava').style.setProperty('--p', `${bookPercent(book)}%`);
  $('#rail').hidden = $('#who').hidden = !!session.special;

  const hasHeart = isHearted(firstVerseOf(session.card));
  $('#mark').classList.toggle('on', hasHeart);
  $('#mark').setAttribute('aria-pressed', hasHeart);
  updateBookmark();
}
