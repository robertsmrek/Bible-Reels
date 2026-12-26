/** Theme, font size and the height of the app. */
import { art } from '../art/brushes.js';
import { onFeedResized, redraw } from '../reader/pager.js';
import { state } from '../state/state.js';
import { isTyping } from './dom.js';

const root = document.documentElement;
const systemLight = matchMedia('(prefers-color-scheme:light)');

export function applyAppearance() {
  const isLight = state.theme === 'light' || (state.theme === 'auto' && systemLight.matches);
  root.style.setProperty('--fs', `${state.fontSize}px`);
  root.dataset.theme = isLight ? 'light' : 'dark';
  if (art.isLight === isLight) return;
  art.isLight = isLight;
  redraw();
}

/**
 * An iPhone home-screen app reports a height without the status bar (WebKit bug 313800), which left an empty strip
 * under the tab bar. The difference is taken from the size of the screen.
 */
function fixStandaloneHeight() {
  const isStandalone = navigator.standalone === true;
  root.classList.toggle('alone', isStandalone);
  if (!isStandalone || isTyping()) return;
  const isPortrait = innerHeight >= innerWidth;
  const { width, height } = screen;
  const full = isPortrait ? Math.max(width, height) : Math.min(width, height);
  const missing = full - innerHeight;
  root.style.setProperty('--full', `${missing > 0 && missing < 100 ? full : innerHeight}px`);
}

/** iOS leaves the page scrolled after the keyboard is closed. */
function restoreAfterKeyboard() {
  if (isTyping()) return;
  scrollTo(0, 0);
  fixStandaloneHeight();
  onFeedResized();
}

export function initAppearance() {
  fixStandaloneHeight();
  addEventListener('resize', fixStandaloneHeight);
  addEventListener('orientationchange', () => setTimeout(fixStandaloneHeight, 300));
  addEventListener('focusout', () => setTimeout(restoreAfterKeyboard, 60));
  systemLight.addEventListener?.('change', applyAppearance);
  applyAppearance();
}
