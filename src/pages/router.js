/**
 * Switches between the pages. `home` is the reading screen, which always exists; every other page is drawn into #page
 * when it is opened.
 */
import { page } from '../lib/dom.js';
import { stopPlaying } from '../playback/player.js';
import { onFeedResized } from '../reader/pager.js';
import { startMovement } from '../reader/pictures.js';
import { resumeCard } from '../reader/reading-time.js';
import { session } from '../reader/session.js';
import { updateHistory } from './back-button.js';
import { stopDrawing } from './parts.js';

/**
 * @typedef {object} Page
 * @property {string} tab            button of the tab bar that is lit
 * @property {string | (() => string)} [parent] page one level up, the reading screen by default
 * @property {(argument?: any) => string} html
 * @property {(argument?: any) => void} [onOpen]  after the HTML is in the document
 * @property {(next: string) => void} [onLeave]   before another page (or the same one again) is drawn
 * @property {boolean} [keepsScroll] keeps the scroll position when it is drawn again
 */

/** @type {Record<string, Page>} filled in by index.js; pages import the router, so it cannot import them */
const pages = {};
export const registerPages = (all) => Object.assign(pages, all);

/** The page to which the back button leads. */
export function parentOf(name) {
  const { parent = 'home' } = pages[name];
  return typeof parent === 'function' ? parent() : parent;
}

/** @param {any} [argument] for `book` the index of the book */
export function openPage(name, argument) {
  const previous = session.page;
  const keptScroll = previous === name && pages[name]?.keepsScroll ? page.scrollTop : 0;
  if (!page.hidden) pages[previous]?.onLeave?.(name);
  if (name === 'plans' && previous !== 'plans') session.pageBeforePlans = previous;
  session.page = name;
  updateHistory();
  stopDrawing();
  const tab = pages[name]?.tab || name;
  for (const button of document.querySelectorAll('nav button')) {
    button.classList.toggle('on', button.dataset.page === tab);
  }

  page.hidden = name === 'home';
  if (name === 'home') {
    resumeCard();
    setTimeout(onFeedResized, 0); // the screen may have been turned meanwhile
    startMovement();
    return;
  }
  stopPlaying();
  page.innerHTML = pages[name].html(argument);
  page.scrollTop = keptScroll;
  pages[name].onOpen?.(argument);
}
