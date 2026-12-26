/**
 * The back button and the back gesture of Android close a panel or go one page up instead of closing the app.
 *
 * Every open layer (a page, a subpage, a panel) has one entry in the history of the browser. When a layer is closed in
 * the app, its entry is removed; when the user goes back, the layer is closed. Not used on iOS, which has no back
 * button and would only add an unwanted swipe, nor inside Claude, whose history belongs to Claude.
 */
import { $, sheet } from '../lib/dom.js';
import { session } from '../reader/session.js';
import { openPage, parentOf } from './router.js';

const isIos = 'standalone' in navigator;
const isEnabled = !isIos && !window.claude;

/** Number of layers in the history; kept in its state, so it survives a reload. */
let depth = 0;
let isGoingBack = false;
let isScheduled = false;

function openLayers() {
  let layers = 0;
  for (let page = session.page; page !== 'home'; page = parentOf(page)) layers++;
  if (!sheet.hidden) layers++;
  if (sheet.querySelector('.picking')) layers++; // the choice of verses in the sharing studio
  return layers;
}

function closeTopLayer() {
  if (!sheet.hidden) $('#sheet [data-a=x]').click();
  else openPage(parentOf(session.page));
}

/** One action can close a panel and open a page; only the result matters. */
export function updateHistory() {
  if (!isEnabled || isScheduled) return;
  isScheduled = true;
  setTimeout(() => {
    isScheduled = false;
    if (isGoingBack) return; // onPopState() calls it again
    const layers = openLayers();
    if (layers < depth) {
      isGoingBack = true;
      history.go(layers - depth);
    }
    while (depth < layers) history.pushState({ depth: ++depth }, '');
  }, 0);
}

function onPopState(event) {
  depth = event.state?.depth || 0;
  if (!isGoingBack) {
    for (let layers = openLayers(); layers > depth; layers--) closeTopLayer();
  }
  isGoingBack = false;
  updateHistory();
}

export function initBackButton() {
  if (!isEnabled) return;
  depth = history.state?.depth || 0;
  addEventListener('popstate', onPopState);
  new MutationObserver(updateHistory).observe(sheet, { attributeFilter: ['hidden', 'class'], subtree: true });
  updateHistory();
}
