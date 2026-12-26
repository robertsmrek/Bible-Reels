/** Menu under the name of the chapter: what to read. */
import { escapeHtml } from '../lib/format.js';
import { openPage } from '../pages/router.js';
import { stopPlaying } from '../playback/player.js';
import { jumpTo, readPlan } from '../reader/navigation.js';
import { currentPlace } from '../reader/places.js';
import { session } from '../reader/session.js';
import { state } from '../state/state.js';
import { BOOKS, CARDS } from '../text/library.js';
import { PLANS } from '../text/plans.js';
import { openMenu } from './sheet.js';

const item = (action, label, value = '') =>
  `<button data-a="${action}"><span>${label}</span>${value && `<em>${escapeHtml(value)}</em>`}</button>`;

export function openChapterMenu() {
  stopPlaying();
  const { book: bookIndex, chapter } = CARDS[session.card];
  const book = BOOKS[bookIndex];
  const plan = PLANS[state.planId];
  const isInPlan = plan && session.mode === 'plan';

  const text = [
    session.mode === 'collection' && item('context', 'Čítať celú kapitolu', `${book.name} ${chapter + 1}`),
    item('chapters', 'Kapitoly', book.name),
    item('books', 'Všetky knihy'),
  ];
  const plans = [
    plan && !isInPlan && item('plan', 'Vrátiť sa k plánu', plan.name),
    item('pick', plan ? 'Zmeniť plán čítania' : 'Vybrať plán čítania', isInPlan ? plan.name : ''),
  ];
  const list = (items) => `<div class="list">${items.filter(Boolean).join('')}</div>`;

  openMenu('Čo chceš čítať', list(text) + list(plans), {
    context: () => jumpTo(currentPlace()),
    chapters: () => openPage('book', bookIndex),
    books: () => openPage('library'),
    plan: readPlan,
    pick: () => openPage('plans'),
  });
}
