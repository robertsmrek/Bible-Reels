/** Pieces of HTML shared by the pages. The data-* attribute of a button names its action, see index.js. */
import { motifIndex } from '../art/scenes.js';
import { $, page } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { chapterPicture, prepareCanvas, releaseCanvas } from '../reader/pictures.js';
import { hasBookmark } from '../reader/places.js';
import { state } from '../state/state.js';
import { verseReference } from '../text/library.js';

/** Title of a main page with an optional button on the right. */
export const pageTitle = (title, button = '') => `<div class="top"><h1>${title}</h1>${button}</div>`;

/** Title of a subpage with a back button. */
export const subpageTitle = (title, action, label = 'Späť') =>
  `<div class="top sub"><button class="icon" data-${action} aria-label="${label}">${ICONS.back}</button><h1>${title}</h1></div>`;

/** Row of a list that opens something. */
export const listRow = (action, label, value = '') =>
  `<button data-${action}><span>${label}</span><em>${value}</em>${ICONS.chevron}</button>`;

export const progressBar = (percent, className = '') =>
  `<div class="bar ${className}"><i style="width:${percent}%"></i></div>`;

/** Segmented switch. @param {[string|number, string][]} options value and label */
export function segments(action, options, current) {
  const buttons = options.map(([value, label]) => {
    const isOn = value === current;
    return `<button class="${isOn ? 'on' : ''}" aria-pressed="${isOn}" data-${action}="${value}">${label}</button>`;
  });
  return `<div class="seg">${buttons.join('')}</div>`;
}

export const bookmarkRow = () =>
  hasBookmark()
    ? `<div class="list bmrow"><button data-bookmark><i></i><span>Záložka</span><em>${escapeHtml(verseReference(state.bookmark.g))}</em>${ICONS.chevron}</button></div>`
    : '';

// ---------- search field ----------

export const searchField = (placeholder) =>
  `<form class="search" role="search" autocomplete="off">${ICONS.search}<input id="q" type="text" inputmode="text" enterkeyhint="search" placeholder="${placeholder}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Hľadať"><button type="button" id="qx" aria-label="Vymazať" hidden>${ICONS.close}</button></form>`;

const SEARCH_DELAY = 180;

/**
 * Connects the field drawn by searchField(). It is a plain text field in a form, because that is what types reliably
 * on the iPhone, and it is never redrawn while the user is typing.
 * @param {(query: string) => void} onQuery called with the trimmed text when it changes
 */
export function initSearchField(initialQuery, onQuery) {
  const field = $('#q');
  const clearButton = $('#qx');
  let timer = 0;
  let lastQuery = '';

  const run = () => {
    clearTimeout(timer);
    const query = field.value.trim();
    if (query === lastQuery) return;
    lastQuery = query;
    onQuery(query);
  };
  const runSoon = () => {
    clearButton.hidden = !field.value;
    clearTimeout(timer);
    timer = setTimeout(run, SEARCH_DELAY);
  };

  if (initialQuery) {
    field.value = initialQuery;
    clearButton.hidden = false;
    run();
  }
  for (const type of ['input', 'keyup', 'change', 'compositionend']) field.addEventListener(type, runSoon);
  field.form.onsubmit = (event) => {
    event.preventDefault();
    run();
    field.blur();
  };
  clearButton.onclick = (event) => {
    event.stopPropagation();
    field.value = '';
    clearButton.hidden = true;
    run();
    field.focus();
  };
}

// ---------- pictures ----------

/** Raised when another page is drawn, so that unfinished drawing stops. */
let drawingId = 0;
export function stopDrawing() {
  drawingId++;
  for (const canvas of page.querySelectorAll('.tile canvas')) releaseCanvas(canvas);
}

/** Attributes of a `.tile` with a picture of a motif or of a chapter; drawTiles() draws it. */
export const motifPicture = (motif, seed) => `data-motif="${motif}" data-seed="${seed}"`;
export const versePicture = ({ book, chapter }) => `data-picture-of="${book}/${chapter}"`;

const TILE_SCALE = 1.5;
/** A still picture: the second of the animation that is shown. */
const STILL_TIME = 2;

function drawTile(tile) {
  const { clientWidth: width, clientHeight: height } = tile;
  if (!tile.isConnected || !width) return;
  const canvas = document.createElement('canvas');
  tile.prepend(canvas);
  tile.classList.add('lit');
  const { motif, seed, pictureOf } = tile.dataset;
  const picture = motif
    ? { motif: motifIndex(motif), seed: seed * 97 + 7 }
    : chapterPicture(...pictureOf.split('/').map(Number));
  prepareCanvas(canvas, picture, width, height, TILE_SCALE)(STILL_TIME);
}

/** Draws the pictures of tiles near the screen; the others wait until they are scrolled closer. */
export function drawTiles() {
  if (state.pictures === 'off' || !window.IntersectionObserver) return;
  const id = drawingId;
  const onSeen = (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (id !== drawingId) return observer.disconnect();
      requestAnimationFrame(() => drawTile(target));
    }
  };
  const observer = new IntersectionObserver(onSeen, { root: page, rootMargin: '120px' });
  for (const tile of page.querySelectorAll('.tile')) observer.observe(tile);
}

/** Read chapters in the grid light up with their picture, a few in every frame. */
export function drawChapterPictures(book) {
  if (state.pictures === 'off') return;
  const id = drawingId;
  const buttons = [...page.querySelectorAll('.chapters .done,.chapters .some')];
  const drawSome = () => {
    if (id !== drawingId) return;
    for (const button of buttons.splice(0, 5)) {
      const canvas = document.createElement('canvas');
      button.prepend(canvas);
      button.classList.add('lit');
      prepareCanvas(canvas, chapterPicture(book, +button.dataset.chapter), 220, 176, 0.75)(STILL_TIME);
    }
    if (buttons.length) requestAnimationFrame(drawSome);
  };
  drawSome();
}
