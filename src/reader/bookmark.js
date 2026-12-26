/** The red ribbon at the top and the button that leads back to it. */
import { $ } from '../lib/dom.js';
import { buzz } from '../lib/haptics.js';
import { animate } from '../lib/motion.js';
import { toast } from '../lib/toast.js';
import { openBookmarkMenu } from '../sheets/bookmark-menu.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { verseReference } from '../text/library.js';
import { updateHeader } from './header.js';
import { goBack, goToBookmark } from './navigation.js';
import { bookmarkCard, canReturn, currentPlace, endVisit, hasBookmark, isVisiting } from './places.js';
import { session } from './session.js';

const HOLD_MS = 450;
const PULL_THRESHOLD = 36;
const MAX_PULL = 110;
/** A click that comes right after a gesture belongs to the gesture. */
const IGNORE_CLICK_MS = 600;

export function putBookmark() {
  if (session.card < 0) return;
  state.bookmark = { ...currentPlace(), t: Date.now() };
  state.readingPlace = state.bookmark.g;
  endVisit();
  save();
  updateHeader();
  buzz(18);
  toast(`Záložka je na ${verseReference(state.bookmark.g)}`);
  const swing = [0, 9, -6, 3.5, -1.5, 0].map((angle) => ({ transform: `rotate(${angle}deg)` }));
  animate($('#ribbon i'), swing, 900, { easing: 'ease-in-out', delay: 120 });
}

export function removeBookmark() {
  state.bookmark = { g: -1, q: 0, p: '', t: Date.now() }; // kept, so that the removal reaches other devices
  save();
  updateHeader();
}

/** none = not placed, here = on this card, away = on another card */
function ribbonStatus() {
  const card = bookmarkCard();
  if (card < 0) return 'none';
  return card === session.card ? 'here' : 'away';
}

export function updateBookmark() {
  const status = ribbonStatus();
  const ribbon = $('#ribbon');
  if (ribbon.dataset.st !== status) ribbon.dataset.st = status;
  const labels = {
    none: 'Vložiť záložku na túto stranu',
    here: 'Záložka je na tejto strane',
    away: hasBookmark() ? `Záložka: ${verseReference(state.bookmark.g)}` : '',
  };
  ribbon.setAttribute('aria-label', labels[status]);
  updateBackButton(status);
}

function updateBackButton(status) {
  const button = $('#backto');
  const wasHidden = button.hidden;
  const isShown = isVisiting() && (status === 'none' ? canReturn() : status === 'away');
  button.hidden = !isShown;
  button.classList.toggle('rib', hasBookmark());
  if (!isShown) return;
  button.querySelector('span').textContent = hasBookmark()
    ? `Na záložku, ${verseReference(state.bookmark.g)}`
    : `Späť na ${verseReference(state.returnTo.g)}`;
  if (wasHidden) {
    const frames = [
      { transform: 'translateY(-24px) scale(.94)', opacity: 0 },
      { transform: 'none', opacity: 1 },
    ];
    animate(button, frames, 360);
  }
}

export function initBookmark() {
  const ribbon = $('#ribbon');
  const cloth = ribbon.querySelector('i');
  let startY = null;
  let pull = 0;
  let holdTimer = 0;
  let gestureEnd = 0;
  let wasPutByHold = false;

  const isHere = () => ribbon.dataset.st === 'here';
  const reset = () => {
    clearTimeout(holdTimer);
    ribbon.classList.remove('hold', 'pull');
    cloth.style.removeProperty('--d');
  };
  const startHold = () => {
    clearTimeout(holdTimer);
    if (isHere()) return;
    ribbon.classList.add('hold');
    holdTimer = setTimeout(() => {
      wasPutByHold = true;
      startY = null;
      reset();
      putBookmark();
    }, HOLD_MS);
  };
  const activate = () => {
    if (hasBookmark()) openBookmarkMenu();
    else putBookmark();
  };

  ribbon.addEventListener('click', () => {
    if (!wasPutByHold && Date.now() - gestureEnd >= IGNORE_CLICK_MS) activate();
  });
  ribbon.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    activate();
  });
  ribbon.addEventListener('contextmenu', (event) => event.preventDefault());

  // touch: hold it or pull it down to put it on this card
  const onStart = (event) => {
    event.stopPropagation(); // the cards must not turn
    wasPutByHold = false;
    gestureEnd = 0;
    pull = 0;
    startY = event.touches.length > 1 ? null : event.touches[0].clientY;
    if (startY === null) reset();
    else startHold();
  };
  const onMove = (event) => {
    event.stopPropagation();
    event.preventDefault();
    if (startY === null || isHere()) return;
    const moved = event.touches[0].clientY - startY;
    if (Math.abs(moved) > 8) {
      clearTimeout(holdTimer);
      ribbon.classList.remove('hold');
    }
    pull = Math.max(0, Math.min(MAX_PULL, moved));
    ribbon.classList.toggle('pull', pull > 8);
    cloth.style.setProperty('--d', pull > 8 ? `${pull}px` : '0px');
  };
  const onEnd = (event) => {
    event.stopPropagation();
    reset();
    if (wasPutByHold || pull > 8) gestureEnd = Date.now();
    wasPutByHold = false;
    if (startY !== null && pull > PULL_THRESHOLD && event.type === 'touchend') putBookmark();
    startY = null;
    pull = 0;
  };
  ribbon.addEventListener('touchstart', onStart, { passive: true });
  ribbon.addEventListener('touchmove', onMove, { passive: false });
  ribbon.addEventListener('touchend', onEnd);
  ribbon.addEventListener('touchcancel', onEnd);

  // the same with a mouse
  ribbon.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse') return;
    wasPutByHold = false;
    gestureEnd = 0;
    startHold();
  });
  for (const type of ['pointerup', 'pointerleave']) {
    ribbon.addEventListener(type, (event) => {
      if (event.pointerType !== 'mouse') return;
      reset();
      if (wasPutByHold) gestureEnd = Date.now();
      wasPutByHold = false;
    });
  }

  $('#backto').onclick = () => (hasBookmark() ? goToBookmark() : goBack());
}
