/**
 * Automatic play: the cards move on by themselves, silently at reading speed or read aloud. Aloud means the voice Lili
 * on the web and the voice of the phone elsewhere. When a voice fails, the cards at least keep moving.
 */
import { INTROS } from '../content/intros.js';
import { $ } from '../lib/dom.js';
import { oneLine } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { openPage } from '../pages/router.js';
import { turnBy } from '../reader/pager.js';
import { lastPosition, session } from '../reader/session.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { BOOKS, CARDS } from '../text/library.js';
import { lili } from './lili.js';
import * as phoneVoice from './phone-voice.js';

const MIN_CARD_MS = 2600;
const PAUSE_BETWEEN_CARDS = 700;

let isOn = false;
/** Set while a card is read aloud; a new object for every card, so that late answers are recognized. */
let utterance = null;
let turnTimer = 0;
let wakeLock = null;

export const isPlaying = () => isOn;

const cardText = () =>
  session.special === 'intro'
    ? `${BOOKS[session.deck[session.position].book].name}. ${INTROS[session.deck[session.position].book].about}`
    : CARDS[session.card].parts.map((part) => oneLine(part.text)).join(' ');

// ---------- button ----------

/** Ring around the button that fills up until the card turns; 0 empties it. */
function fillRing(ms) {
  const ring = $('#listen .ringp');
  const fresh = ring.cloneNode(); // a new element starts the animation from the beginning
  fresh.style.animationDuration = `${ms}ms`;
  fresh.classList.toggle('run', ms > 0);
  ring.replaceWith(fresh);
}

function showButton(on) {
  const button = $('#listen');
  button.classList.toggle('on', on);
  button.setAttribute('aria-pressed', on);
  button.setAttribute('aria-label', on ? 'Zastaviť' : 'Prehrávať');
  button.querySelector('.pl').toggleAttribute('hidden', on);
  button.querySelector('.pa').toggleAttribute('hidden', !on);
  fillRing(0);
}

// ---------- playing ----------

function clearTurnTimer() {
  clearTimeout(turnTimer);
  turnTimer = 0;
}

function turnAfter(ms) {
  turnTimer = setTimeout(() => {
    turnTimer = 0;
    if (isOn && !session.isFingerDown) turnBy(1);
  }, ms);
}

function playSilently() {
  const ms = Math.max(MIN_CARD_MS, (cardText().length / state.playPace) * 1000 + PAUSE_BETWEEN_CARDS);
  fillRing(ms);
  turnAfter(ms);
}

function playAloud() {
  const position = session.position;
  const mine = (utterance = {});
  const isCurrent = () => utterance === mine && isOn;
  const onEnd = (pause = 0) => {
    if (!isCurrent()) return;
    utterance = null;
    if (position === session.position) turnAfter(pause);
  };
  const onFail = (message) => {
    if (!isCurrent()) return;
    utterance = null;
    toast(message);
    playSilently();
  };

  if (lili) {
    lili.play(position).then(
      (isFinished) => isFinished && onEnd(),
      (error) => onFail(`Hlas zlyhal (${String(error.message || error).slice(0, 40)}), karty len posúvam`),
    );
  } else {
    phoneVoice.speak(cardText(), { onEnd, onFail: () => onFail('Hlas sa nespustil, karty len posúvam') });
  }
}

/** Plays the card on the screen and then turns to the next one. */
function playCard() {
  clearTurnTimer();
  if (session.special === 'done' || session.position >= lastPosition()) return stopPlaying();
  if (state.playMode === 'voice') playAloud();
  else playSilently();
}

export function stopPlaying() {
  if (!isOn) return;
  isOn = false;
  utterance = null;
  clearTurnTimer();
  phoneVoice.stop();
  lili?.stop();
  wakeLock?.release?.().catch(() => {});
  wakeLock = null;
  showButton(false);
}

/** A finger on the screen holds the timer; onCardSettled() starts the card again. */
export function pausePlaying() {
  if (!turnTimer) return;
  clearTurnTimer();
  fillRing(0);
}

export function onCardSettled(hasMoved) {
  const isWaiting = turnTimer || utterance;
  if (isOn && (hasMoved || !isWaiting)) playCard();
}

function keepScreenOn() {
  navigator.wakeLock?.request('screen').then(
    (lock) => {
      if (isOn) wakeLock = lock;
      else lock.release();
    },
    () => {},
  );
}

export function togglePlaying() {
  if (isOn) return stopPlaying();
  if (state.playMode === 'voice' && lili) {
    if (!lili.isDownloaded) {
      toast('Najprv si stiahni hlas');
      return openPage('settings');
    }
    lili.unlock();
    if (!lili.isReady) toast('Pripravujem hlas');
  } else if (state.playMode === 'voice' && !phoneVoice.canSpeakSlovak()) {
    const reason = phoneVoice.isSupported ? 'V telefóne chýba slovenský hlas' : 'Čítanie nahlas tu nefunguje';
    toast(`${reason}, karty len posúvam`);
    state.playMode = 'scroll';
    save();
  }
  isOn = true;
  showButton(true);
  if (state.playMode !== 'voice' && !state.playHintShown) {
    state.playHintShown = 1;
    toast('Karty sa posúvajú samy. Hlas zapneš v Nastaveniach.');
  }
  keepScreenOn();
  playCard();
}
