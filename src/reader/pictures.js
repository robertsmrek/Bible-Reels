/** Pictures behind the cards: drawing, fading in, slow movement and the faint copy behind the rest of a chapter. */
import { art, drawScene } from '../art/scenes.js';
import { feed } from '../lib/dom.js';
import { prefersReducedMotion } from '../lib/motion.js';
import { BOOKS, CARDS } from '../text/library.js';
import { state } from '../state/state.js';
import { cardHeight, liveCards, settledPosition } from './pager.js';
import { isReadingVisible, isTextAt, session } from './session.js';

const MAX_PIXEL_RATIO = 2;

/** Motif and seed of a chapter. They are fixed, so a chapter always has the same picture. */
export const chapterPicture = (book, chapter) => ({
  motif: parseInt(BOOKS[book].motifs[chapter], 16),
  seed: book * 1009 + chapter * 31 + 7,
});

/** Prepares a canvas. Returns a function that draws the picture at a time in seconds. */
export function prepareCanvas(canvas, { motif, seed }, width, height, scale) {
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  context.scale(scale, scale);
  const draw = drawScene(motif, seed, width, height);
  return (time) => {
    try {
      draw(context, time);
    } catch {
      slowFrames = Infinity; // no more animation; the text matters more than the picture
    }
  };
}

/** iOS frees the memory of a canvas only when its size is set to zero. */
export function releaseCanvas(canvas) {
  if (canvas) canvas.width = canvas.height = 0;
}

// ---------- opening cards ----------
// Drawn after the text is on the screen, one per frame, so that neither the start nor swiping waits for them.

const waiting = [];

/** Adds a picture to the opening card of a chapter. */
export function addPicture(view, book, chapter) {
  const canvas = document.createElement('canvas');
  canvas.className = 'art';
  canvas.setAttribute('aria-hidden', 'true');
  view.element.prepend(canvas);
  const scale = Math.min(MAX_PIXEL_RATIO, devicePixelRatio || 1);
  view.draw = prepareCanvas(canvas, chapterPicture(book, chapter), feed.clientWidth, cardHeight, scale);
  view.time = 0;
  waiting.push(view);
  if (waiting.length === 1) setTimeout(drawNext, 30);
}

function drawNext() {
  const view = waiting.shift();
  if (view?.element.isConnected) {
    view.draw(view.time);
    view.element.classList.add('seen');
  }
  if (waiting.length) requestAnimationFrame(drawNext);
}

// ---------- backdrops ----------
// Other cards of the chapter have a faint copy of the picture as a plain CSS background, which is cheap to move.

const MAX_BACKDROPS = 6;
const backdrops = new Map();
let backdropTimer = 0;

function backdropOf(book, chapter) {
  const key = `${book}/${chapter}/${cardHeight}/${art.isLight}`;
  if (backdrops.has(key)) return backdrops.get(key);

  const width = feed.clientWidth;
  const canvas = document.createElement('canvas');
  prepareCanvas(canvas, chapterPicture(book, chapter), width, cardHeight, 1)(0);
  const context = canvas.getContext('2d');
  if (art.isLight) {
    context.globalCompositeOperation = 'difference';
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, cardHeight);
    context.globalCompositeOperation = 'source-over';
  }
  context.globalAlpha = 0.7;
  context.fillStyle = art.isLight ? '#fff' : '#000';
  context.fillRect(0, 0, width, cardHeight);
  const url = `url(${canvas.toDataURL('image/jpeg', 0.85)})`;
  releaseCanvas(canvas);

  backdrops.set(key, url);
  if (backdrops.size > MAX_BACKDROPS) backdrops.delete(backdrops.keys().next().value);
  return url;
}

function addNextBackdrop() {
  if (session.isFingerDown) return;
  for (const [position, view] of liveCards) {
    if (!isTextAt(position) || view.draw || view.hasBackdrop) continue;
    view.hasBackdrop = true;
    const { book, chapter } = CARDS[session.deck[position]];
    try {
      view.element.style.backgroundImage = backdropOf(book, chapter);
    } catch {
      // without a canvas the card simply stays plain
    }
    backdropTimer = setTimeout(addNextBackdrop, 16);
    return;
  }
}

export function scheduleBackdrops() {
  clearTimeout(backdropTimer);
  if (state.pictures === 'all') backdropTimer = setTimeout(addNextBackdrop, 200);
}

// ---------- slow movement of the picture on the screen ----------

const FRAME_INTERVAL = 31;
const SLOW_FRAME = 18;
const MAX_SLOW_FRAMES = 12;
const MAX_SECONDS = 90;
let frameRequest = 0;
let lastFrame = 0;
let slowFrames = 0;

export function startMovement() {
  if (frameRequest) return;
  lastFrame = 0;
  frameRequest = requestAnimationFrame(moveFrame);
}

function moveFrame(now) {
  frameRequest = 0;
  const view = liveCards.get(session.position);
  const canMove =
    view?.element.classList.contains('seen') &&
    !session.isFingerDown &&
    session.position === settledPosition &&
    isReadingVisible() &&
    !prefersReducedMotion() &&
    slowFrames <= MAX_SLOW_FRAMES &&
    view.time <= MAX_SECONDS;
  if (!canMove) return;

  if (now - lastFrame >= FRAME_INTERVAL) {
    view.time += lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.03;
    lastFrame = now;
    const start = performance.now();
    view.draw(view.time);
    if (performance.now() - start > SLOW_FRAME) slowFrames++;
  }
  frameRequest = requestAnimationFrame(moveFrame);
}
