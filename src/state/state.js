/**
 * Everything the app remembers. Change it directly and then call save() from sync.js.
 *
 * The records below (Place, Note, …) have short keys, because they are written to storage as they are and there can be
 * thousands of them. Do not rename the keys: progress and backups of users would be lost.
 *
 * @typedef {object} Place       a card in the text
 * @property {number} g          index of its first verse; -1 = none
 * @property {number} q          which card of a very long verse (usually 0)
 * @property {string} p          plan in which the place was left, or ''
 *
 * @typedef {Place & {t: number}} Bookmark        t: when it was put there
 * @typedef {Place & {a: boolean, n: number}} ReturnPlace
 *   a: the plan was read ahead of its day; n: cards read since the jump
 *
 * @typedef {{c: number, s: number, n: number, v?: number}} DayStats  characters, seconds, turned cards, new verses
 * @typedef {{day: number, on: string, at: number}} PlanProgress
 *   day: finished days; on: calendar day when the last one was finished; at: verse where the current day was left
 * @typedef {{c: number, n: string, k: string[], t: number}} Note
 *   colour of the highlight (0 = none), text, labels, time of the last change
 */
export const state = {
  // reading place
  /** First verse of the card last shown in free reading. */
  verse: 0,
  /** The same for the Old and the New Testament and for books outside the Bible; -1 = not opened yet. */
  lastByPart: [0, -1],
  /** Verse where the user really reads: the last card read there, not just looked at. -1 = unknown. */
  readingPlace: -1,
  /** Calendar day on which free reading was used last. */
  freeReadingDay: '',
  /** @type {Bookmark|null} the red ribbon */
  bookmark: null,
  /** @type {ReturnPlace|null} the place left by a jump to another one */
  returnTo: null,

  // plans
  planId: '',
  /** @type {Record<string, PlanProgress>} */
  planProgress: {},
  /** Calendar day on which the end card of the daily goal was shown. */
  goalDoneOn: '',

  // saved verses
  /** @type {Record<number, number>} verse -> time; a negative time means that the heart was removed */
  hearts: {},
  /** @type {Record<number, Note>} an empty note means that it was removed */
  notes: {},

  // statistics
  cardsTurned: 0,
  secondsRead: 0,
  /** @type {Record<string, DayStats>} by calendar day */
  days: {},

  // settings
  fontSize: 22,
  theme: 'dark', // dark, light, auto
  pictures: 'all', // all, open (only at the beginning of a chapter), off
  goalMinutes: 10,
  playMode: 'scroll', // scroll (only turn the cards), voice
  playPace: 15, // characters per second
  haptics: 1,
  savedSort: 'new', // new, book
  /** Tab of the library: a PART, or LIBRARY_TAB.DISCOVER. */
  libraryTab: 2,
  playHintShown: 0,
  /** Last style used in the sharing studio, see share/options.js. */
  shareStyle: null,

  /** Time of the last change, decides which of two devices is newer. */
  savedAt: 0,
};

export const LIBRARY_TAB = { OLD: 0, NEW: 1, DISCOVER: 2 };

/** @returns {PlanProgress} */
export const newPlanProgress = () => ({ day: 0, on: '', at: 0 });
