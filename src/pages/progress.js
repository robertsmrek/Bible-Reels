/** Statistics: percentages, today, the last week. */
import {
  CHARS_PER_SECOND,
  escapeHtml,
  formatDuration,
  formatNumber,
  formatPercent,
  inMonth,
  isoDay,
  plural,
} from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { biblePercent, partPercent, readCount, streak } from '../state/reading.js';
import { newPlanProgress, state } from '../state/state.js';
import { BIBLE_LENGTH, BIBLE_VERSES, PART } from '../text/library.js';
import { PLANS, describeChapters, planSchedule } from '../text/plans.js';
import { listRow, pageTitle, progressBar } from './parts.js';

const WEEKDAYS = ['Ne', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So'];
const CHART_HEIGHT = 66;
/** The measured reading speed is used only after so many seconds of reading. */
const ENOUGH_READING = 600;

const labelledValue = (label, value) =>
  `<div class="value-row"><span>${label}</span><span>${value}</span></div>`;

function planHtml() {
  const plan = PLANS[state.planId];
  if (!plan) {
    return `<div class="list plan-row">${listRow('plans', 'Plán čítania', 'Voľné čítanie')}</div>`;
  }
  const progress = state.planProgress[state.planId] || newPlanProgress();
  const isFinished = progress.day >= plan.days;
  const isDoneToday = progress.on === isoDay();
  let text = 'Plán máš dočítaný.';
  if (!isFinished) {
    const chapters = escapeHtml(describeChapters(planSchedule(state.planId)[progress.day]));
    text = `${isDoneToday ? 'Dnes hotovo. Zajtra' : 'Dnes'}: ${chapters}`;
  }
  return `<div class="plan on"><div class="value-row"><h3>${plan.name}</h3><span>${isFinished ? 'Hotovo' : `Deň ${progress.day + 1} z ${plan.days}`}</span></div>
    ${progressBar((100 * progress.day) / plan.days, 'g')}<p>${text}</p>
    <div class="two"><button class="btn main" data-today-portion>${isFinished || isDoneToday ? 'Otvoriť' : 'Čítať'}</button><button class="btn" data-plans>Zmeniť plán</button></div></div>`;
}

/** Seconds left to the end of the Bible, at the measured speed of the user. */
function estimateTimeLeft() {
  const charactersRead = Object.values(state.days).reduce((sum, day) => sum + day.c, 0);
  const isMeasured = state.secondsRead > ENOUGH_READING && charactersRead;
  const speed = isMeasured ? Math.max(6, Math.min(35, charactersRead / state.secondsRead)) : CHARS_PER_SECOND;
  return (BIBLE_LENGTH * (1 - biblePercent() / 100)) / speed;
}

function forecast() {
  if (biblePercent() >= 100) return 'Prečítal si celú Bibliu.';
  const secondsLeft = estimateTimeLeft();
  const end = new Date();
  end.setDate(end.getDate() + Math.ceil(secondsLeft / (state.goalMinutes * 60)));
  return `Pri ${state.goalMinutes} minútach denne dočítaš v ${inMonth(end)}. Zostáva asi ${Math.round(secondsLeft / 3600)} h.`;
}

function weekHtml(goalSeconds) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - 6 + i);
    return { name: WEEKDAYS[date.getDay()], seconds: state.days[isoDay(date)]?.s || 0, isToday: i === 6 };
  });
  const highest = Math.max(goalSeconds, ...days.map((day) => day.seconds));
  const columns = days.map(({ name, seconds, isToday }) => {
    const minutes = seconds >= 30 ? Math.max(1, Math.round(seconds / 60)) : '';
    const height = (CHART_HEIGHT * seconds) / highest;
    return `<div class="${seconds >= goalSeconds ? 'ok' : ''} ${isToday ? 'now' : ''}">${minutes}<i style="height:${height}px"></i>${name}</div>`;
  });
  return `<div class="week">${columns.join('')}</div>`;
}

const partHtml = (name, part) =>
  labelledValue(name, formatPercent(partPercent(part))) + progressBar(partPercent(part));

export const progressPage = {
  tab: 'progress',
  html() {
    const goalSeconds = state.goalMinutes * 60;
    const secondsToday = state.days[isoDay()]?.s || 0;
    const days = streak();
    const settings = `<button class="icon" data-settings aria-label="Nastavenia">${ICONS.settings}</button>`;
    return `${pageTitle('Môj pokrok', settings)}
      <div class="huge">${formatPercent(biblePercent())}</div><p class="lead">${forecast()}</p>
      ${planHtml()}
      ${labelledValue('Dnes', `${formatDuration(secondsToday)} z ${state.goalMinutes} min`)}
      ${progressBar(Math.min(100, (100 * secondsToday) / goalSeconds), 'g')}
      <div class="three">
        <div><b>${formatNumber(days)}</b><span>${plural(days, 'deň', 'dni', 'dní')} v rade</span></div>
        <div><b>${formatNumber(readCount.biblical)}</b><span>z ${formatNumber(BIBLE_VERSES)} veršov</span></div>
        <div><b>${formatNumber(state.cardsTurned)}</b><span>${plural(state.cardsTurned, 'scroll', 'scrolly', 'scrollov')}</span></div>
      </div>
      <h4>Posledných 7 dní</h4>${weekHtml(goalSeconds)}
      <h4>Celá Biblia</h4>${partHtml('Starý zákon', PART.OLD)}${partHtml('Nový zákon', PART.NEW)}
      ${labelledValue('Čas čítania spolu', formatDuration(state.secondsRead))}`;
  },
};
