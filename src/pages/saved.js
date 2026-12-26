/** Saved verses: one list of hearts, highlights and notes, where every verse is only once. All filters combine. */
import { $, page } from '../lib/dom.js';
import { daysBetween, escapeHtml, formatNumber, isoDay, normalize, oneLine, plural } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { HIGHLIGHT_NAMES, allLabels, heartedVerses, isEmptyNote, noteOf } from '../state/notes.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { BOOKS, CARDS, VERSES, cardOfVerse, cardReference, verseReference } from '../text/library.js';
import { bookmarkRow, initSearchField, pageTitle, searchField } from './parts.js';

/**
 * @typedef {{verse: number, hasHeart: boolean, color: number, note: string, labels: string[], time: number,
 *   reference: string, text: string}} SavedItem
 */

const PAGE_SIZE = 60;
const NEXT_PAGE_SIZE = 100;
/** With more items the books stay folded and serve as an index. */
const FOLD_BOOKS_OVER = 25;
/** Hearts from the first version have no real time. */
const REAL_TIMES_SINCE = Date.parse('2020-01-01');

/** @type {Record<string, [string, (item: SavedItem) => boolean]>} */
const KINDS = {
  all: ['Všetko', () => true],
  hearts: ['Srdiečka', (item) => item.hasHeart],
  highlights: ['Zvýraznené', (item) => item.color > 0],
  notes: ['Poznámky', (item) => !!item.note],
};

const noFilter = () => ({ query: '', kind: 'all', color: 0, label: '' });
let filter = noFilter();
let shownItems = PAGE_SIZE;
let scrollTop = 0;
const openBooks = new Set();

// ---------- data ----------

/** @returns {SavedItem[]} */
function savedItems() {
  const items = new Map();
  for (const verse of heartedVerses()) {
    const card = CARDS[cardOfVerse(verse)]; // a heart belongs to the whole card
    items.set(verse, {
      verse,
      hasHeart: true,
      color: 0,
      note: '',
      labels: [],
      time: state.hearts[verse],
      reference: cardReference(card),
      text: card.parts.map((part) => part.text).join(' '),
    });
  }
  for (const verse of Object.keys(state.notes).map(Number)) {
    const { c: color, n: note, k: labels, t } = noteOf(verse);
    if (isEmptyNote(state.notes[verse])) continue;
    const base = items.get(verse) || {
      verse,
      hasHeart: false,
      reference: verseReference(verse),
      text: VERSES[verse].text,
    };
    items.set(verse, { ...base, color, note, labels, time: Math.max(base.time || 0, t) });
  }
  return [...items.values()];
}

function matches(item, words) {
  if (!KINDS[filter.kind][1](item)) return false;
  if (filter.kind === 'highlights' && filter.color && item.color !== filter.color) return false;
  if (filter.label && !item.labels.includes(filter.label)) return false;
  if (!words.length) return true;
  const { book, chapter, number } = VERSES[item.verse];
  const abbreviation = `${BOOKS[book].abbr} ${chapter + 1},${number}`;
  const text = normalize([item.reference, abbreviation, item.text, item.note, ...item.labels].join(' '));
  return words.every((word) => text.includes(word));
}

/** Heading in the list sorted by time. */
function periodOf(time) {
  if (time < REAL_TIMES_SINCE) return 'Staršie';
  const date = new Date(time);
  const days = Math.round(daysBetween(isoDay(date), isoDay()));
  if (days <= 0) return 'Dnes';
  if (days === 1) return 'Včera';
  if (days < 7) return 'Posledných 7 dní';
  const month = date.toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' });
  return month[0].toUpperCase() + month.slice(1);
}

// ---------- HTML ----------

function itemHtml(item) {
  const reference = escapeHtml(item.reference);
  const note = item.note ? `<em>${escapeHtml(item.note)}</em>` : '';
  const labels = item.labels.length ? `<small>${item.labels.map(escapeHtml).join(', ')}</small>` : '';
  return `<div class="saved-item ${item.color ? `c${item.color}` : ''}">
    <button class="hit" data-verse="${item.verse}"><b>${reference}${item.hasHeart ? ICONS.heart : ''}</b>${note}<span>${escapeHtml(oneLine(item.text))}</span>${labels}</button>
    <button class="more" data-edit="${item.verse}" aria-label="Upraviť ${reference}">${ICONS.more}</button></div>`;
}

const chip = (action, value, label, count, isOn) =>
  `<button data-${action}="${escapeHtml(value)}" class="${isOn ? 'on' : ''}" aria-pressed="${isOn}">${label} <i>${formatNumber(count)}</i></button>`;

function filtersHtml(items, labels) {
  const kinds = Object.entries(KINDS).map(([kind, [label, belongs]]) =>
    chip('saved-kind', kind, label, items.filter(belongs).length, filter.kind === kind),
  );
  let html = `<div class="filters">${kinds.join('')}</div>`;
  if (filter.kind === 'highlights') {
    const colors = HIGHLIGHT_NAMES.map((name, color) => {
      const isOn = filter.color === color;
      return `<button data-saved-color="${color}" class="${color ? `h${color}` : 'any'} ${isOn ? 'on' : ''}" aria-pressed="${isOn}" aria-label="${color ? name : 'Všetky farby'}">${color ? '' : 'Všetky'}</button>`;
    });
    html += `<div class="filters color-filter">${colors.join('')}</div>`;
  }
  if (labels.length) {
    const chips = labels.map(([label, count]) =>
      chip('saved-label', label, escapeHtml(label), count, filter.label === label),
    );
    html += `<div class="filters label-filter">${chips.join('')}</div>`;
  }
  return html;
}

function listByBook(items) {
  const books = new Map();
  for (const item of items.sort((a, b) => a.verse - b.verse)) {
    const { book } = VERSES[item.verse];
    if (!books.has(book)) books.set(book, []);
    books.get(book).push(item);
  }
  const isFolded = items.length > FOLD_BOOKS_OVER && books.size > 1 && !filter.query;
  const sections = [...books].map(([book, bookItems]) => {
    const name = escapeHtml(BOOKS[book].name);
    const isOpen = !isFolded || openBooks.has(book);
    const heading = isFolded
      ? `<button class="book-fold ${isOpen ? 'on' : ''}" data-saved-book="${book}" aria-expanded="${isOpen}"><span>${name}</span><i>${bookItems.length}</i>${ICONS.chevron}</button>`
      : `<h4>${name}</h4>`;
    return heading + (isOpen ? bookItems.map(itemHtml).join('') : '');
  });
  return sections.join('');
}

function listByTime(items) {
  items.sort((a, b) => b.time - a.time || a.verse - b.verse);
  let html = '';
  let period = '';
  for (const item of items.slice(0, shownItems)) {
    if (periodOf(item.time) !== period) {
      period = periodOf(item.time);
      html += `<h4>${period}</h4>`;
    }
    html += itemHtml(item);
  }
  const hasMore = items.length > shownItems;
  return html + (hasMore ? '<button class="go" data-saved-more>Zobraziť ďalšie</button>' : '');
}

function resultsHtml() {
  const all = savedItems();
  if (!all.length) {
    return `${bookmarkRow()}<p class="empty message">Zatiaľ tu nič nemáš. Keď ťa niečo zaujme, ťukni na text dvakrát. Podržaním verša ho zvýrazníš, pridáš poznámku alebo štítok.</p>`;
  }
  const labels = allLabels();
  if (!labels.some(([label]) => label === filter.label)) filter.label = ''; // its last use was removed

  const words = normalize(filter.query).split(/\s+/).filter(Boolean);
  const items = all.filter((item) => matches(item, words));
  const isFiltered = filter.query || filter.label || filter.kind !== 'all';
  const sortLabel = state.savedSort === 'new' ? 'Od najnovších' : 'Podľa knihy';
  const head = `${isFiltered ? '' : bookmarkRow()}${filtersHtml(all, labels)}
    <div class="sort-bar"><span>${formatNumber(items.length)} ${plural(items.length, 'položka', 'položky', 'položiek')}</span><button data-saved-sort>${sortLabel}${ICONS.sort}</button></div>`;
  if (!items.length) {
    const clear = isFiltered ? '<button class="go" data-saved-clear>Zrušiť filtre</button>' : '';
    return `${head}<p class="empty">Nič tu nesedí. Skús iné slovo alebo zruš filter.</p>${clear}`;
  }
  return head + (state.savedSort === 'book' ? listByBook(items) : listByTime(items));
}

/** Draws the results again and keeps the filters scrolled where they were. */
function drawResults() {
  const offsets = [...page.querySelectorAll('.filters')].map((row) => row.scrollLeft);
  $('#res').innerHTML = resultsHtml();
  page.querySelectorAll('.filters').forEach((row, i) => (row.scrollLeft = offsets[i] || 0));
}

function changeFilter(changes) {
  filter = { ...filter, ...changes };
  shownItems = PAGE_SIZE;
  drawResults();
}

export const savedPage = {
  tab: 'saved',
  html: () => `${pageTitle('Uložené')}${searchField('Hľadať v uložených')}<div id="res"></div>`,
  onOpen() {
    drawResults();
    page.scrollTop = scrollTop;
    initSearchField(filter.query, (query) => changeFilter({ query }));
  },
  onLeave: () => (scrollTop = page.scrollTop),
};

export const savedActions = {
  savedKind: (kind) => changeFilter({ kind, color: 0 }),
  savedColor: (color) => changeFilter({ color: +color }),
  savedLabel: (label) => changeFilter({ label: filter.label === label ? '' : label }),
  savedSort() {
    state.savedSort = state.savedSort === 'new' ? 'book' : 'new';
    save();
    drawResults();
  },
  savedBook(book) {
    if (!openBooks.delete(+book)) openBooks.add(+book);
    drawResults();
  },
  savedMore() {
    shownItems += NEXT_PAGE_SIZE;
    drawResults();
  },
  savedClear() {
    filter = noFilter();
    $('#q').value = '';
    $('#qx').hidden = true;
    page.scrollTop = 0;
    drawResults();
  },
};
