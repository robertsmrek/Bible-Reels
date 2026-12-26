/**
 * State <-> JSON for the storage of the phone, the account and backups.
 *
 * Stored names are short and must not change. Reading merges the stored progress into the current one, so that two
 * devices never lose anything: read verses are united, counters keep the higher value, and settings and the reading
 * place follow the newer device. Stored data is not trusted; every value is checked.
 */
import { VERSES } from '../text/library.js';
import { PLANS } from '../text/plans.js';
import { cleanLabels } from './notes.js';
import { markRead, readRanges } from './reading.js';
import { state } from './state.js';

const FORMAT_VERSION = 2;
const MAX_NOTE_LENGTH = 2000;
const ONE_DAY = 86_400_000;

/** Settings: name in state -> [stored name, check]. */
const oneOf =
  (...values) =>
  (value) =>
    values.includes(value);
const between = (min, max) => (value) => value >= min && value <= max;
const SETTINGS = {
  fontSize: ['fs', between(16, 30)],
  goalMinutes: ['goal', between(1, 240)],
  theme: ['theme', oneOf('dark', 'light', 'auto')],
  pictures: ['bg', oneOf('all', 'open', 'off')],
  playMode: ['auto', oneOf('scroll', 'voice')],
  playPace: ['pace', between(5, 40)],
  playHintShown: ['hint', oneOf(1)],
  haptics: ['hap', oneOf(0, 1)],
  savedSort: ['ssort', oneOf('new', 'book')],
  libraryTab: ['shelf2', oneOf(0, 1, 2)],
  shareStyle: ['share', (value) => !!value && typeof value === 'object'],
};

export function serialize() {
  const stored = {
    ver: FORMAT_VERSION,
    ts: state.savedAt,
    read: readRanges()
      .map(([first, last]) => `${first}-${last}`)
      .join(','),
    v: state.verse,
    last: state.lastByPart,
    rd: state.readingPlace,
    fm: state.freeReadingDay,
    bm: state.bookmark,
    back: state.returnTo,
    plan: state.planId,
    plans: state.planProgress,
    doneOn: state.goalDoneOn,
    mk: state.hearts,
    notes: state.notes,
    scrolls: state.cardsTurned,
    sec: Math.round(state.secondsRead),
    days: state.days,
  };
  for (const [name, [storedName]] of Object.entries(SETTINGS)) {
    if (state[name] !== null) stored[storedName] = state[name];
  }
  return JSON.stringify(stored);
}

const isVerse = (value) => value >= 0 && value < VERSES.length;
const number = (value) => +value || 0;
const planOrNone = (id) => (PLANS[id] ? id : '');

// A correction of the text removed a few bogus verses, so positions saved in format 1 are shifted.
const removedVerses = window.GONE || [];
const shiftFromVersion1 = (verse) => verse - removedVerses.filter((removed) => removed < verse).length;

function mergeReadVerses(ranges, convert) {
  for (const range of String(ranges || '').split(',')) {
    if (!/^\d+-\d+$/.test(range)) continue;
    const [first, last] = range.split('-').map((verse) => convert(+verse));
    if (first >= 0 && last < VERSES.length) for (let verse = first; verse <= last; verse++) markRead(verse);
  }
}

function mergeHearts(stored, convert) {
  // format 1 had a plain list of verses without times
  const oldList = Array.isArray(stored.marks) ? stored.marks : [];
  const oldTime = Math.max(1, number(stored.ts) - 1000);
  const hearts = stored.mk || Object.fromEntries(oldList.map((verse, i) => [convert(verse), oldTime + i]));
  for (const [verse, time] of Object.entries(hearts)) {
    const isNewer = Number.isFinite(time) && Math.abs(time) > Math.abs(state.hearts[verse] || 0);
    if (isVerse(+verse) && isNewer) state.hearts[verse] = time;
  }
}

function mergeNotes(notes = {}) {
  for (const [verse, note] of Object.entries(notes || {})) {
    if (!isVerse(+verse) || number(note.t) <= (state.notes[verse]?.t || 0)) continue;
    const text = String(note.n || '').slice(0, MAX_NOTE_LENGTH);
    state.notes[verse] = { c: number(note.c), n: text, k: cleanLabels(note.k), t: +note.t };
  }
}

function mergeDays(days) {
  for (const [day, stats] of Object.entries(days || {})) {
    const mine = state.days[day] || {};
    const higher = (key) => Math.max(mine[key] || 0, number(stats[key]));
    state.days[day] = { v: higher('v'), c: higher('c'), s: higher('s'), n: higher('n') };
  }
}

function mergePlanProgress(plans, isNewer) {
  for (const [id, progress] of Object.entries(plans || {})) {
    const mine = state.planProgress[id];
    const isFurther = !mine || progress.day > mine.day || (progress.day === mine.day && isNewer);
    if (!PLANS[id] || !isFurther) continue;
    state.planProgress[id] = {
      day: number(progress.day),
      on: String(progress.on || ''),
      at: number(progress.at),
    };
  }
}

function mergeBookmark(bookmark) {
  if (!bookmark || !Number.isInteger(bookmark.g) || bookmark.g >= VERSES.length) return;
  if (number(bookmark.t) <= (state.bookmark?.t || 0)) return;
  state.bookmark = { g: bookmark.g, q: number(bookmark.q), t: +bookmark.t, p: planOrNone(bookmark.p) };
}

function takePlaceAndSettings(stored, convert) {
  if ('plan' in stored) state.planId = planOrNone(stored.plan);
  for (const [name, [storedName, isValid]] of Object.entries(SETTINGS)) {
    if (isValid(stored[storedName])) state[name] = stored[storedName];
  }
  const verse = convert(+stored.v);
  if (isVerse(verse)) state.verse = verse;
  if (Array.isArray(stored.last)) state.lastByPart = stored.last.map((v) => (isVerse(v) ? convert(v) : -1));
  const readingPlace = convert(+(stored.rd ?? -1));
  state.readingPlace = isVerse(readingPlace) ? readingPlace : -1;
  state.freeReadingDay = String(stored.fm || '');
  const back = stored.back;
  state.returnTo =
    back && isVerse(back.g)
      ? { g: +back.g, q: number(back.q), p: planOrNone(back.p), a: !!back.a, n: number(back.n) }
      : null;
  state.savedAt = Math.min(+stored.ts, Date.now() + ONE_DAY); // a clock set to the future must not win for ever
}

/**
 * Merges stored progress into the state.
 * @param {object} stored parsed JSON
 * @returns {boolean} true when the stored progress was newer, so the reading place may have moved
 */
export function mergeStored(stored) {
  if (!stored || typeof stored !== 'object') return false;
  const convert = stored.ver >= 2 ? (verse) => verse : shiftFromVersion1;
  const isNewer = number(stored.ts) > state.savedAt;

  mergeReadVerses(stored.read, convert);
  mergeHearts(stored, convert);
  mergeNotes(stored.notes);
  mergeDays(stored.days);
  mergePlanProgress(stored.plans, isNewer);
  mergeBookmark(stored.bm);
  state.cardsTurned = Math.max(state.cardsTurned, number(stored.scrolls));
  state.secondsRead = Math.max(state.secondsRead, number(stored.sec));
  if (stored.doneOn > state.goalDoneOn) state.goalDoneOn = String(stored.doneOn);
  if (isNewer) takePlaceAndSettings(stored, convert);
  estimateReadingPlace();
  return isNewer;
}

/** Older saves have no reading place; the end of the longest run of read verses is the best guess. */
function estimateReadingPlace() {
  if (state.readingPlace >= 0) return;
  let longest = 0;
  for (const [first, last] of readRanges()) {
    if (last - first + 1 <= longest) continue;
    longest = last - first + 1;
    state.readingPlace = last;
  }
}
