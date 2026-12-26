/** Library: search, the Discover tab and the books of both testaments. */
import { $, page } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { bookPercent } from '../state/reading.js';
import { LIBRARY_TAB, state } from '../state/state.js';
import { BOOKS, PART, VERSES } from '../text/library.js';
import { discoverHtml } from './discover.js';
import { bookmarkRow, drawTiles, initSearchField, searchField, segments } from './parts.js';
import { searchResultsHtml } from './search-results.js';

const MIN_QUERY_LENGTH = 2;

let query = '';
let discoverScroll = 0;

function booksHtml(part) {
  const books = BOOKS.filter((book) => book.part === part).map(
    (book) =>
      `<button data-book="${book.index}"><span class="ring" style="--p:${bookPercent(book)}%"><b>${book.abbr}</b></span>${book.name}</button>`,
  );
  return `<div class="books">${books.join('')}</div>`;
}

function continueRow(verse) {
  if (!(verse >= 0)) return '';
  const { book, chapter } = VERSES[verse];
  return `<div class="list"><button data-continue="${verse}"><span>Pokračovať</span><em>${escapeHtml(BOOKS[book].name)} ${chapter + 1}</em>${ICONS.chevron}</button></div>`;
}

function tabHtml() {
  const tab = state.libraryTab;
  const tabs = segments(
    'library-tab',
    [
      [LIBRARY_TAB.DISCOVER, 'Objav'],
      [LIBRARY_TAB.OLD, 'Starý zákon'],
      [LIBRARY_TAB.NEW, 'Nový zákon'],
    ],
    tab,
  );
  if (tab === LIBRARY_TAB.DISCOVER) return `<div class="block">${tabs}</div>${discoverHtml()}`;
  const outside = tab === LIBRARY_TAB.OLD ? `<h4>Mimo Biblie</h4>${booksHtml(PART.OUTSIDE)}` : '';
  return `<div class="block">${tabs}</div><div class="block">${bookmarkRow()}</div>
    ${continueRow(state.lastByPart[tab])}${booksHtml(tab)}${outside}`;
}

export function showLibraryTab() {
  $('#res').innerHTML = tabHtml();
  setTimeout(drawTiles, 0);
}

function showResults() {
  if (query.length < MIN_QUERY_LENGTH) showLibraryTab();
  else $('#res').innerHTML = searchResultsHtml(query);
}

export const libraryPage = {
  tab: 'library',
  html: () => `${searchField('Slovo alebo miesto, napr. Jn 3,16')}<div id="res"></div>`,
  onOpen() {
    showLibraryTab();
    if (!query && state.libraryTab === LIBRARY_TAB.DISCOVER) page.scrollTop = discoverScroll;
    initSearchField(query, (text) => {
      query = text;
      showResults();
    });
  },
  onLeave(next) {
    if (state.libraryTab !== LIBRARY_TAB.DISCOVER) return;
    // opening the library again or one of its books starts from the top
    discoverScroll = next === 'library' || next === 'book' ? 0 : page.scrollTop;
  },
};
