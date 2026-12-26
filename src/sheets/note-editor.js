/** Panel with the highlight, the note and the labels of a verse. */
import { sheet } from '../lib/dom.js';
import { escapeHtml, normalize, oneLine } from '../lib/format.js';
import { buzz, ticLabel } from '../lib/haptics.js';
import { animate, spring } from '../lib/motion.js';
import { openPage } from '../pages/router.js';
import { stopPlaying } from '../playback/player.js';
import { redraw } from '../reader/pager.js';
import { session } from '../reader/session.js';
import {
  HIGHLIGHT_NAMES,
  MAX_LABEL_LENGTH,
  allLabels,
  cleanLabels,
  noteOf,
  updateNote,
} from '../state/notes.js';
import { save } from '../state/sync.js';
import { CARDS, VERSES, cardOfVerse, verseReference } from '../text/library.js';
import { closeSheet, liftAboveKeyboard } from './sheet.js';

/** After the finger is lifted, the end of the hold must not count as a tap. */
const IGNORE_TAP_MS = 250;

const pressed = (isOn) => `class="${isOn ? 'on' : ''}" aria-pressed="${isOn}"`;

function versesHtml(verses, current) {
  if (verses.length < 2) return '';
  const buttons = verses.map((verse) => {
    const number = escapeHtml(VERSES[verse].number);
    return `<button data-verse="${verse}" ${pressed(verse === current)} aria-label="Verš ${number}">${number}</button>`;
  });
  return `<div class="chips">${buttons.join('')}</div>`;
}

const colorsHtml = (current) =>
  HIGHLIGHT_NAMES.map(
    (name, color) =>
      `<div class="tic-wrap"><button data-color="${color}" class="d${color} ${color === current ? 'on' : ''}" aria-label="${name}" aria-pressed="${color === current}"></button>${ticLabel()}</div>`,
  ).join('');

function labelsHtml(selected, isAdding) {
  const labels = new Set([...selected, ...allLabels().map(([label]) => label)]);
  const buttons = [...labels].map(
    (label) =>
      `<button data-label="${escapeHtml(label)}" ${pressed(selected.includes(label))}>${escapeHtml(label)}</button>`,
  );
  const addButton = isAdding ? '' : '<button data-label="" class="new">+ Štítok</button>';
  const form = `<form class="newtag"><input type="text" maxlength="${MAX_LABEL_LENGTH}" enterkeyhint="done" autocomplete="off" placeholder="Napr. modlitba, útecha" aria-label="Názov štítka"><button>Pridať</button></form>`;
  return `<div class="tags">${buttons.join('')}${addButton}</div>${isAdding ? form : ''}`;
}

/**
 * @param {number} verse
 * @param {{isFingerDown?: boolean}} options isFingerDown: opened by holding a verse, the finger is still on the screen
 */
export function openNoteEditor(verse, { isFingerDown = false } = {}) {
  stopPlaying();
  const card = session.page === 'saved' ? cardOfVerse(verse) : session.card;
  const verses = [...new Set(CARDS[card].parts.map((part) => part.verse))];
  if (!verses.includes(verse)) verse = verses[0];
  let isAddingLabel = false;
  let ignoreTapsUntil = 0;

  function change(changes) {
    updateNote(verse, changes);
    save();
  }

  function draw() {
    const note = noteOf(verse);
    sheet.innerHTML = `<div role="dialog" aria-label="Zvýrazniť a poznámka" class="note">
      ${versesHtml(verses, verse)}
      <p class="quote">${escapeHtml(oneLine(VERSES[verse].text))}</p>
      <div class="dots">${colorsHtml(note.c)}</div>
      <textarea aria-label="Poznámka" maxlength="2000" placeholder="Poznámka k veršu ${escapeHtml(verseReference(verse))}">${escapeHtml(note.n)}</textarea>
      ${labelsHtml(note.k, isAddingLabel)}
      <button class="go main" data-a="x">Hotovo</button></div>`;
    sheet.querySelector('textarea').oninput = (event) => change({ n: event.target.value });
    const form = sheet.querySelector('.newtag');
    if (form) {
      form.onsubmit = (event) => {
        event.preventDefault();
        finishAddingLabel();
      };
    }
  }

  function finishAddingLabel() {
    if (!isAddingLabel) return;
    const [label] = cleanLabels([sheet.querySelector('.newtag input')?.value]);
    isAddingLabel = false;
    if (label) {
      const existing = allLabels().find(([other]) => normalize(other) === normalize(label));
      change({ k: cleanLabels([...noteOf(verse).k, existing ? existing[0] : label]) });
    }
    draw();
  }

  function close() {
    finishAddingLabel();
    closeSheet();
    redraw();
    if (session.page === 'saved') openPage('saved');
  }

  function pickLabel(label) {
    if (!label) {
      isAddingLabel = true;
      draw();
      sheet.querySelector('.newtag input').focus();
      return;
    }
    const labels = noteOf(verse).k;
    change({ k: labels.includes(label) ? labels.filter((other) => other !== label) : [...labels, label] });
    buzz(8);
    draw();
  }

  function pickColor(color) {
    change({ c: color });
    draw();
    buzz(8);
    spring(sheet.querySelector('.dots .on'), 0.8, 1.2);
  }

  /** The panel does not react until the finger that opened it is lifted. */
  function waitForFinger() {
    sheet.classList.add('deaf');
    ignoreTapsUntil = Infinity;
    const onLift = () => {
      removeEventListener('touchend', onLift, true);
      removeEventListener('touchcancel', onLift, true);
      ignoreTapsUntil = Date.now() + IGNORE_TAP_MS;
      setTimeout(() => sheet.classList.remove('deaf'), 120);
    };
    addEventListener('touchend', onLift, true);
    addEventListener('touchcancel', onLift, true);
  }

  draw();
  sheet.className = 'low';
  sheet.hidden = false;
  const frames = [{ transform: 'translateY(60%)' }, { transform: 'none' }];
  animate(sheet.firstElementChild, frames, 260, { easing: 'cubic-bezier(.2,.8,.25,1)' });
  liftAboveKeyboard();
  if (isFingerDown) waitForFinger();

  sheet.onclick = (event) => {
    if (Date.now() < ignoreTapsUntil) return;
    const { a: action, label, verse: other, color } = event.target.dataset;
    if (event.target === sheet || action === 'x') close();
    else if (label !== undefined) pickLabel(label);
    else if (other) {
      finishAddingLabel();
      verse = +other;
      draw();
    } else if (color) pickColor(+color);
  };
}
