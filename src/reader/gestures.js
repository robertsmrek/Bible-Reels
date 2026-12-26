/** Swiping, wheel and keyboard: everything that turns cards by hand. */
import { $, home, isTyping, sheet } from '../lib/dom.js';
import { buzz } from '../lib/haptics.js';
import { pausePlaying } from '../playback/player.js';
import { openNoteEditor } from '../sheets/note-editor.js';
import { cancelRest, cardHeight, moveTrack, turnBy, turnTo, visiblePosition } from './pager.js';
import { lastPosition, session } from './session.js';

const HOLD_MS = 480;
/** A finger that moved less than this is still tapping. */
const TAP_TOLERANCE = 8;
/** Speed of a flick in px/ms, and the share of the screen that is enough for a slow drag. */
const FLICK_SPEED = 0.2;
const DRAG_SHARE = 0.065;
const EDGE_RESISTANCE = 0.3;

/**
 * @typedef {object} Drag
 * @property {number} position  where the track was when the finger came down; may be between two cards
 * @property {''|'turn'|'inner'|'none'} kind  inner: scrolls a text that does not fit; none: not a swipe
 * @property {[number, number][]} trail  last [time, y] of the finger, for its speed
 */
/** @type {Drag|null} */
let drag = null;
let holdTimer = 0;

function onTouchStart(event) {
  if (event.touches.length > 1) return finishDrag();
  const { clientX, clientY } = event.touches[0];
  const position = visiblePosition();
  cancelRest();
  session.isFingerDown = true;
  pausePlaying();
  moveTrack(position, 0); // catches a card in the middle of a turn

  const text = event.target.closest?.('.txt');
  const isScrollable = text && text.scrollHeight > text.clientHeight + 1;
  drag = {
    position,
    startX: clientX,
    startY: clientY,
    kind: '',
    trail: [[event.timeStamp, clientY]],
    text: isScrollable ? text : null,
    textTop: text ? text.scrollTop : 0,
  };

  // holding a verse opens its note
  const verse = event.target.closest?.('p[data-verse]');
  clearTimeout(holdTimer);
  if (!verse) return;
  holdTimer = setTimeout(() => {
    if (!drag || drag.kind) return;
    drag.kind = 'none';
    buzz(12);
    openNoteEditor(+verse.dataset.verse, { isFingerDown: true });
  }, HOLD_MS);
}

function kindOfDrag(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy) * 1.2) return 'none';
  const { text } = drag;
  if (!text) return 'turn';
  const canScroll = dy > 0 ? text.scrollTop + text.clientHeight < text.scrollHeight - 1 : text.scrollTop > 1;
  return canScroll ? 'inner' : 'turn';
}

function onTouchMove(event) {
  event.preventDefault();
  if (!drag) return;
  const { clientX, clientY } = event.touches[0];
  const dx = drag.startX - clientX;
  const dy = drag.startY - clientY; // positive = towards the next card
  if (!drag.kind) {
    if (Math.hypot(dx, dy) < TAP_TOLERANCE) return;
    clearTimeout(holdTimer);
    drag.kind = kindOfDrag(dx, dy);
  }
  if (drag.kind === 'inner') drag.text.scrollTop = drag.textTop + dy;
  if (drag.kind !== 'turn') return;

  drag.trail.push([event.timeStamp, clientY]);
  if (drag.trail.length > 12) drag.trail.shift();
  const wanted = drag.position + dy / cardHeight;
  let position = Math.max(session.position - 1, Math.min(session.position + 1, wanted));
  const last = lastPosition();
  if (position < 0) position *= EDGE_RESISTANCE;
  if (position > last) position = last + (position - last) * EDGE_RESISTANCE;
  moveTrack(position, 0);
}

/** Without an event (cancelled, second finger) the card returns to its place. */
function finishDrag(event) {
  clearTimeout(holdTimer);
  session.isFingerDown = false;
  if (!drag) return;
  const { kind, startY, trail } = drag;
  drag = null;
  if (!event || kind !== 'turn') return turnTo(session.position, 280);

  const y = event.changedTouches[0].clientY;
  const dy = startY - y;
  const start = trail.find(([time]) => event.timeStamp - time < 120);
  const speed = start && event.timeStamp > start[0] ? (start[1] - y) / (event.timeStamp - start[0]) : 0;
  // A quick flick or a deliberate drag turns the card; dragging back cancels it.
  let direction = 0;
  if (Math.abs(speed) > FLICK_SPEED) direction = Math.sign(speed);
  else if (Math.abs(dy) > cardHeight * DRAG_SHARE) direction = Math.sign(dy);
  if (direction !== Math.sign(dy)) direction = 0;
  const duration = Math.round(Math.max(200, Math.min(340, 340 - Math.abs(speed) * 70)));
  turnTo(session.position + direction, duration);
}

/** Mouse wheel and trackpad: one card for one push, however long its inertia lasts. */
function wheelHandler() {
  let lastTime = 0;
  let lastDelta = 0;
  let lockedUntil = 0;
  return (event) => {
    event.preventDefault();
    const now = Date.now();
    const delta = Math.abs(event.deltaY);
    const isNewPush = now - lastTime > 140 || delta > lastDelta * 1.6 + 8;
    lastTime = now;
    lastDelta = delta;
    if (delta < 4 || now < lockedUntil || !isNewPush) return;
    lockedUntil = now + 380;
    turnBy(Math.sign(event.deltaY));
  };
}

function onKeyDown(event) {
  const isSheetOpen = !sheet.hidden;
  if (event.key === 'Escape' && isSheetOpen) return $('#sheet [data-a=x]').click();
  if (session.page !== 'home' || isSheetOpen) return;
  const isSpace = event.key === ' ' && event.target === document.body;
  const isNext = event.key === 'ArrowDown' || event.key === 'PageDown' || isSpace;
  const isPrevious = event.key === 'ArrowUp' || event.key === 'PageUp';
  if (!isNext && !isPrevious) return;
  event.preventDefault();
  turnBy(isNext ? 1 : -1);
}

/** Behaves like an app: no selected text, copy menu or dragging, except in text fields and the finished picture. */
function preventTextSelection() {
  const isAllowed = (node) => {
    const element = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    return !!element?.closest?.('input,textarea,.view img');
  };
  for (const type of ['selectstart', 'contextmenu', 'dragstart']) {
    document.addEventListener(type, (event) => {
      if (!isAllowed(event.target)) event.preventDefault();
    });
  }
  document.addEventListener('selectionchange', () => {
    const selection = getSelection?.();
    if (selection && !selection.isCollapsed && !isAllowed(selection.anchorNode) && !isTyping()) {
      selection.removeAllRanges();
    }
  });
}

export function initGestures() {
  // on the whole screen, so that swipes work over the buttons as well
  home.addEventListener('touchstart', onTouchStart, { passive: true });
  home.addEventListener('touchmove', onTouchMove, { passive: false });
  home.addEventListener('touchend', finishDrag);
  home.addEventListener('touchcancel', () => finishDrag());
  home.addEventListener('wheel', wheelHandler(), { passive: false });
  addEventListener('keydown', onKeyDown);
  preventTextSelection();
}
