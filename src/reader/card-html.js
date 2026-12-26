/** HTML of the cards. */
import { INTROS } from '../content/intros.js';
import { STORIES } from '../content/stories.js';
import {
  escapeHtml,
  formatDuration,
  formatNumber,
  formatReadingTime,
  isoDay,
  plural,
  tieShortWords,
} from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { isEmptyNote, noteOf } from '../state/notes.js';
import { streak } from '../state/reading.js';
import { state } from '../state/state.js';
import { storiesInGroup } from '../text/collections.js';
import { BOOKS, CARDS } from '../text/library.js';
import { PLANS, describeChapters, planSchedule } from '../text/plans.js';
import { isTextAt, cardAt, session, unreadCardsInDeck } from './session.js';

const POEM_LINE_LENGTH = 75;

/** True for special cards and for the first card of a chapter: they carry the picture. */
export function isOpeningCard(position) {
  if (!isTextAt(position)) return true;
  const card = cardAt(position);
  const { book, chapter } = CARDS[card];
  return BOOKS[book].chapters[chapter].firstCard === card;
}

/** @param {import('../text/library.js').CardPart} part */
function verseHtml(part, showNumber) {
  const number = part.number && showNumber ? `<sup>${escapeHtml(part.number)}</sup>` : '';
  const note = noteOf(part.verse);
  const highlight = (html) => (note.c ? `<mark class="h${note.c}">${html}</mark>` : html);
  const pen = part.isLast && !isEmptyNote({ ...note, c: 0 }) ? ICONS.pen : '';

  const lines = part.text.split('\n');
  const isPoem = lines.length > 1 && lines.every((line) => line.length < POEM_LINE_LENGTH);
  if (isPoem) {
    const html = lines.map((line, i) => {
      const before = i ? '' : number;
      const after = i === lines.length - 1 ? pen : '';
      return `<span class="poem-line">${before}${highlight(tieShortWords(escapeHtml(line)))}${after}</span>`;
    });
    return `<p data-verse="${part.verse}">${html.join('')}</p>`;
  }
  const text = tieShortWords(escapeHtml(part.text)).replace(/\n/g, '<br>');
  return `<p data-verse="${part.verse}">${number}${highlight(text)}${pen}</p>`;
}

function textHtml(position) {
  const card = CARDS[session.deck[position]];
  const isOpening = isOpeningCard(position);
  const chapterNumber = isOpening ? `<div class="chapter-number">${card.chapter + 1}</div>` : '';
  const parts = card.parts.map((part, i) => {
    const heading = part.heading ? `<h3>${escapeHtml(part.heading)}</h3>` : '';
    return heading + verseHtml(part, !(isOpening && i === 0)); // the big chapter number stands for the first one
  });
  return chapterNumber + parts.join('');
}

function introHtml(bookIndex) {
  const book = BOOKS[bookIndex];
  const { author = '', written = '', about = '' } = INTROS[bookIndex] || {};
  const chapters = book.chapters.length;
  return `<h2>${escapeHtml(book.name)}</h2><p>${tieShortWords(escapeHtml(about))}</p>
    <dl><dt>Autor</dt><dd>${tieShortWords(escapeHtml(author))}</dd>
    <dt>Vznik</dt><dd>${escapeHtml(written)}</dd>
    <dt>Dĺžka</dt><dd>${chapters} ${plural(chapters, 'kapitola', 'kapitoly', 'kapitol')}, asi ${formatReadingTime(book.length)}</dd></dl>`;
}

const END_TEXT = {
  people: 'Toto boli hlavné chvíle, ktoré o tejto postave Biblia rozpráva.',
  'famous-places': 'Sem sa oplatí vracať.',
};

/** Card after the last verse of a topic or a story. */
function endHtml() {
  const { kind, name, group, index } = session.collection;
  let text = 'To sú všetky verše k tejto téme. Ktorý ťa oslovil, tomu daj srdiečko.';
  let next;
  if (kind === 'story') {
    text = END_TEXT[group] || 'Príbeh máš za sebou.';
    const stories = storiesInGroup(group);
    next = stories[stories.indexOf(index) + 1];
  }
  const nextButton =
    next === undefined
      ? ''
      : `<button class="act" data-do="next">Ďalej: ${escapeHtml(STORIES[next].name)}</button>`;
  return `<h2>${escapeHtml(name)}</h2><p>${text}</p>${nextButton}
    <button class="act ${nextButton && 'alt'}" data-do="discover">Späť na Objav</button>`;
}

/** Card after the daily portion of a plan, or after the daily goal in free reading. */
export function doneHtml() {
  const day = state.days[isoDay()] || { s: 0, v: 0 };
  const newVerses = day.v || 0;
  const days = streak();
  const summary = (more = '') => `<dl>
    <dt>Dnes</dt><dd>${formatDuration(day.s)} čítania, ${formatNumber(newVerses)} ${plural(newVerses, 'nový verš', 'nové verše', 'nových veršov')}</dd>
    <dt>V rade</dt><dd>${days} ${plural(days, 'deň', 'dni', 'dní')}</dd>${more}</dl>`;

  if (session.mode !== 'plan') {
    return `<h2>Na dnes hotovo</h2><p>Splnil si svojich ${state.goalMinutes} minút. Môžeš telefón pokojne odložiť.</p>
      ${summary()}<button class="act" data-do="continue">Čítať ďalej</button>`;
  }

  const plan = PLANS[state.planId];
  const progress = state.planProgress[state.planId];
  if (progress.day >= plan.days) {
    return `<h2>Plán je dokončený</h2><p>${escapeHtml(plan.name)}: prečítal si všetkých ${plan.days} dní.</p>
      ${summary()}<button class="act" data-do="plans">Vybrať ďalší plán</button>`;
  }

  const isDayOpen = progress.day === session.planDay;
  if (isDayOpen && (progress.on !== isoDay() || session.deck.length > 1)) {
    const left = unreadCardsInDeck().length;
    return `<h2>Ešte niečo chýba</h2><p>Z dnešnej porcie ${plural(left, 'ostala', 'ostali', 'ostalo')} ${left} ${plural(left, 'strana', 'strany', 'strán')}, cez ktoré si len preletel.</p>
      <button class="act" data-do="unread">Vrátiť sa k nim</button>`;
  }

  const next = describeChapters(planSchedule(state.planId)[progress.day]);
  return `<h2>Na dnes hotovo</h2><p>Deň ${progress.day} z ${plan.days} máš za sebou.</p>
    ${summary(`<dt>Nabudúce</dt><dd>${escapeHtml(next)}</dd>`)}
    <button class="act" data-do="ahead">Pokračovať ďalším dňom</button>`;
}

export function cardHtml(position) {
  if (isTextAt(position)) return textHtml(position);
  const item = session.deck[position];
  if (item.kind === 'intro') return introHtml(item.book);
  return item.kind === 'end' ? endHtml() : doneHtml();
}
