/** Behaviour common to the bottom panels: closing by a pull and staying above the keyboard. */
import { appElement, isTyping, sheet } from '../lib/dom.js';
import { prefersReducedMotion } from '../lib/motion.js';
import { startMovement } from '../reader/pictures.js';

const CLOSE_PULL = 90;
const PULL_TOLERANCE = 8;
/** Smaller differences are browser bars, not a keyboard. */
const MIN_KEYBOARD_HEIGHT = 120;

const isStudio = () => sheet.classList.contains('studio');

export function closeSheet() {
  sheet.hidden = true;
  sheet.innerHTML = '';
  sheet.className = '';
  sheet.onclick = sheet.oninput = null;
  startMovement();
}

/**
 * Panel with a list of actions.
 * @param {string} label accessible name
 * @param {string} html  buttons with data-a="name of the action"
 * @param {Record<string, () => void>} actions
 */
export function openMenu(label, html, actions) {
  sheet.innerHTML = `<div role="dialog" aria-label="${label}" class="menu">${html}<button class="go" data-a="x">Zavrieť</button></div>`;
  sheet.hidden = false;
  sheet.onclick = (event) => {
    const isOutside = event.target === sheet;
    const action = isOutside ? 'x' : event.target.closest('[data-a]')?.dataset.a;
    if (!action) return;
    closeSheet();
    actions[action]?.();
  };
}

/** iOS lays the keyboard over the page, so the panel is lifted above it. */
export function liftAboveKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport || sheet.hidden || isStudio()) return;
  const covered = appElement.getBoundingClientRect().bottom - viewport.offsetTop - viewport.height;
  const isKeyboardOpen = isTyping() && covered > MIN_KEYBOARD_HEIGHT;
  sheet.style.setProperty('--kb', `${isKeyboardOpen ? covered : 0}px`);
  sheet.style.setProperty('--room', `${isKeyboardOpen ? viewport.height : appElement.clientHeight}px`);
  sheet.classList.toggle('kbd', isKeyboardOpen);
}

function initPullToClose() {
  let panel = null;
  let startX = 0;
  let startY = null;
  let pull = 0;
  let isPulling = false;

  const onStart = (event) => {
    startY = null;
    const isIgnored =
      event.touches.length > 1 ||
      isStudio() ||
      sheet.classList.contains('deaf') ||
      event.target === sheet ||
      event.target.closest('textarea,input');
    panel = sheet.firstElementChild;
    if (isIgnored || !panel || panel.scrollTop > 0) return;
    startX = event.touches[0].clientX;
    startY = event.touches[0].clientY;
    pull = 0;
    isPulling = false;
  };
  const onMove = (event) => {
    if (startY === null) return;
    const down = event.touches[0].clientY - startY;
    const sideways = Math.abs(event.touches[0].clientX - startX);
    if (!isPulling) {
      if (Math.abs(down) < PULL_TOLERANCE && sideways < PULL_TOLERANCE) return;
      if (down <= 0 || sideways > down) {
        startY = null;
        return;
      }
      isPulling = true;
    }
    event.preventDefault();
    pull = Math.max(0, down);
    panel.style.transition = 'none';
    panel.style.transform = `translateY(${pull}px)`;
  };
  const onEnd = (event) => {
    const wasPulling = startY !== null && isPulling;
    startY = null;
    isPulling = false;
    if (!wasPulling) return;
    if (pull <= CLOSE_PULL || event.type !== 'touchend') {
      panel.style.transition = 'transform .22s ease-out';
      panel.style.transform = '';
      return;
    }
    const closing = panel;
    closing.style.transition = 'transform .18s ease-in';
    closing.style.transform = 'translateY(110%)';
    const close = () => {
      if (closing.isConnected && !sheet.hidden) sheet.click(); // the same as a tap outside the panel
    };
    setTimeout(close, prefersReducedMotion() ? 0 : 170);
  };
  sheet.addEventListener('touchstart', onStart, { passive: true });
  sheet.addEventListener('touchmove', onMove, { passive: false });
  sheet.addEventListener('touchend', onEnd);
  sheet.addEventListener('touchcancel', onEnd);
}

export function initSheet() {
  for (const type of ['resize', 'scroll']) window.visualViewport?.addEventListener(type, liftAboveKeyboard);
  addEventListener('focusin', () => setTimeout(liftAboveKeyboard, 60));
  addEventListener('focusout', () => setTimeout(liftAboveKeyboard, 80));
  initPullToClose();
}
