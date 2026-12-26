/** Pure helpers for text, numbers and dates. No DOM and no app state. */

/** Average reading speed used for estimates, in characters per second. */
export const CHARS_PER_SECOND = 15;

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const formatNumber = (n) => n.toLocaleString('sk-SK');

/** Slovak plural: plural(3, 'deň', 'dni', 'dní') -> 'dni'. */
export const plural = (n, one, few, many) => (n === 1 ? one : n > 1 && n < 5 ? few : many);

/** '0,35 %'. Never shows 0 % for something started or 100 % for something unfinished. */
export function formatPercent(p) {
  if (p <= 0) return '0 %';
  if (p < 0.01) return '<0,01 %';
  if (p >= 100) return '100 %';
  const digits = p < 1 ? p.toFixed(2) : p < 99.95 ? p.toFixed(1) : '99,9';
  return `${digits.replace('.', ',')} %`;
}

/** Time that was measured, from seconds. */
export function formatDuration(seconds) {
  if (seconds < 60) return `${Math.round(seconds)} s`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} min`;
  const minutes = seconds < 36000 ? `${Math.round((seconds % 3600) / 60)} min` : '';
  return `${Math.floor(seconds / 3600)} h ${minutes}`;
}

/** Estimated reading time of a text with the given number of characters. */
export function formatReadingTime(length) {
  const minutes = Math.max(1, Math.round(length / CHARS_PER_SECOND / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${(Math.round(minutes / 30) / 2).toLocaleString('sk-SK')} h`;
}

/** Local calendar day as 'YYYY-MM-DD'; the key of all daily statistics. */
export function isoDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

/** Whole days between two 'YYYY-MM-DD' days. Noon keeps it safe from daylight saving time. */
export const daysBetween = (from, to) => (new Date(`${to}T12:00`) - new Date(`${from}T12:00`)) / 86_400_000;

/** For searching: no diacritics, lower case. */
export const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const SINGLE_LETTER_WORD = /(^|[\s„(])([aikosuvz]) /gi;
/** Slovak typography: a single-letter word must not stay at the end of a line. */
export const tieShortWords = (text) =>
  text.replace(SINGLE_LETTER_WORD, '$1$2\u00a0').replace(SINGLE_LETTER_WORD, '$1$2\u00a0');

export const oneLine = (text) => text.replace(/\n/g, ' ');

const MONTHS_LOCATIVE = {
  január: 'januári',
  február: 'februári',
  marec: 'marci',
  apríl: 'apríli',
  máj: 'máji',
  jún: 'júni',
  júl: 'júli',
  august: 'auguste',
  september: 'septembri',
  október: 'októbri',
  november: 'novembri',
  december: 'decembri',
};
/** 'marci 2027', for sentences such as "dočítaš v marci 2027". */
export const inMonth = (date) =>
  date
    .toLocaleDateString('sk-SK', { month: 'long', year: 'numeric' })
    .replace(/^(\S+)/, (month) => MONTHS_LOCATIVE[month] || month);
