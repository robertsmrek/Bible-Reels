/** Hearts, highlights, notes and labels of verses. */
import { CARDS } from '../text/library.js';
import { state } from './state.js';

const MAX_LABELS = 12;
export const MAX_LABEL_LENGTH = 30;

export const HIGHLIGHT_NAMES = ['Bez farby', 'Žltá', 'Zelená', 'Modrá', 'Ružová'];

const isHearted = (verse) => state.hearts[verse] > 0;

/** Negative time = removed; it is kept so that the removal also reaches other devices. */
const setHeart = (verse, on) => (state.hearts[verse] = on ? Date.now() : -Date.now());

/** A heart belongs to a whole card. It is stored under its first verse, or another one if the cards were cut anew. */
export const hasHeart = (card) => CARDS[card].parts.some((part) => isHearted(part.verse));

export function toggleHeart(card, on) {
  const verses = CARDS[card].parts.map((part) => part.verse);
  if (!on) verses.filter(isHearted).forEach((verse) => setHeart(verse, false));
  else if (!hasHeart(card)) setHeart(verses[0], true);
}

/** @returns {number[]} verses, newest first */
export const heartedVerses = () =>
  Object.keys(state.hearts)
    .filter(isHearted)
    .map(Number)
    .sort((a, b) => state.hearts[b] - state.hearts[a]);

/** @returns {import('./state.js').Note} */
export function noteOf(verse) {
  const { c = 0, n = '', k = [], t = 0 } = state.notes[verse] || {};
  return { c: c || 0, n: n || '', k: k || [], t };
}

export const isEmptyNote = (note) => !note.c && !note.n && !note.k?.length;

export function updateNote(verse, changes) {
  state.notes[verse] = { ...noteOf(verse), ...changes, t: Date.now() };
}

/** Trims labels, drops empty and repeated ones. */
export function cleanLabels(labels) {
  const cleaned = (Array.isArray(labels) ? labels : [])
    .map((label) => String(label).replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL_LENGTH))
    .filter(Boolean);
  return [...new Set(cleaned)].slice(0, MAX_LABELS);
}

/** All labels as [label, count], the most used first. */
export function allLabels() {
  const counts = new Map();
  for (const note of Object.values(state.notes)) {
    for (const label of note.k || []) counts.set(label, (counts.get(label) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'sk'));
}
