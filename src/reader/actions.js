/** Buttons over the text, double tap and the buttons on special cards. */
import { $, feed, home } from '../lib/dom.js';
import { allowTextTick, buzz } from '../lib/haptics.js';
import { animate, burst, spring } from '../lib/motion.js';
import { openPage } from '../pages/router.js';
import { togglePlaying } from '../playback/player.js';
import { openStudio } from '../share/studio.js';
import { openChapterMenu } from '../sheets/chapter-menu.js';
import { openNoteEditor } from '../sheets/note-editor.js';
import { isHearted, setHeart } from '../state/notes.js';
import { LIBRARY_TAB, state } from '../state/state.js';
import { save } from '../state/sync.js';
import { storyAt } from '../text/collections.js';
import { firstVerseOf } from '../text/library.js';
import { updateHeader } from './header.js';
import { readCollection, readPlan } from './navigation.js';
import { showPosition, turnBy } from './pager.js';
import { session, unreadCardsInDeck } from './session.js';

const DOUBLE_TAP_MS = 320;

/** The heart button turns the heart on and off, a double tap only on. */
function toggleHeart({ onlyOn = false } = {}) {
  const verse = firstVerseOf(session.card);
  const button = $('#mark');
  const icon = button.querySelector('svg');
  const isOn = onlyOn || !isHearted(verse);
  if (isOn !== isHearted(verse)) setHeart(verse, isOn);
  save();
  updateHeader();
  buzz(isOn ? 14 : 8);
  if (isOn) {
    spring(icon, 0.6, 1.35);
    burst(button);
  } else {
    const frames = [{ transform: 'scale(1)' }, { transform: 'scale(.72)' }, { transform: 'scale(1)' }];
    animate(icon, frames, 240, { easing: 'ease-out' });
  }
}

/** Large heart flying from the place of a double tap. */
function showFlyingHeart({ clientX, clientY }) {
  const area = home.getBoundingClientRect();
  const heart = $('#mark svg').cloneNode(true);
  heart.setAttribute('class', 'pop');
  heart.style.left = `${Math.max(60, Math.min(area.width - 60, clientX - area.left))}px`;
  heart.style.top = `${Math.max(110, clientY - area.top - 46)}px`;
  heart.style.setProperty('--t', `${Math.round(Math.random() * 36 - 18)}deg`);
  home.append(heart);
  setTimeout(() => heart.remove(), 860);
}

/** Buttons on special cards, by their data-do. */
const cardActions = {
  continue: () => turnBy(1),
  plans: () => openPage('plans'),
  next: () => readCollection(storyAt(session.collection.index + 1)),
  discover: () => {
    state.libraryTab = LIBRARY_TAB.DISCOVER;
    openPage(session.storyGroup ? 'group' : 'library');
  },
  ahead: () => {
    session.isReadingAhead = true;
    readPlan();
  },
  unread: () => showPosition(Math.max(0, session.deck.indexOf(unreadCardsInDeck()[0]))),
};

export function initActions() {
  let lastTap = 0;
  feed.addEventListener('click', (event) => {
    const action = event.target.closest('[data-do]')?.dataset.do;
    if (action) return cardActions[action]();
    if (session.special) return;
    const now = Date.now();
    if (now - lastTap >= DOUBLE_TAP_MS) {
      lastTap = now;
      return;
    }
    lastTap = 0;
    allowTextTick();
    toggleHeart({ onlyOn: true });
    showFlyingHeart(event);
  });

  $('#who').onclick = openChapterMenu;
  $('#mark').onclick = () => toggleHeart();
  $('#share').onclick = () => {
    buzz(8);
    spring($('#share svg'), 0.8, 1.15);
    openStudio();
  };
  $('#pen').onclick = () => {
    buzz(8);
    spring($('#pen svg'), 0.8, 1.15);
    openNoteEditor(firstVerseOf(session.card));
  };
  $('#listen').onclick = () => {
    buzz(10);
    spring($('#listen'), 0.82, 1.12);
    togglePlaying();
  };
}
