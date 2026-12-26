/** Choice of the reading plan. */
import { formatReadingTime } from '../lib/format.js';
import { freeReadingCard, readFreely, readPlan } from '../reader/navigation.js';
import { session } from '../reader/session.js';
import { newPlanProgress, state } from '../state/state.js';
import { save } from '../state/sync.js';
import { PLANS, dailyLength } from '../text/plans.js';
import { subpageTitle } from './parts.js';
import { openPage, parentOf } from './router.js';

const optionHtml = (id, name, about, status = '') => {
  const isOn = state.planId === id;
  return `<button data-plan="${id}" class="${isOn ? 'on' : ''}" aria-pressed="${isOn}"><i></i><span><b>${name}</b><small>${about}</small>${status && `<small class="n">${status}</small>`}</span></button>`;
};

function planHtml([id, plan]) {
  const daysRead = state.planProgress[id]?.day || 0;
  let status = '';
  if (daysRead >= plan.days) status = 'Dokončený';
  else if (daysRead) status = `Prečítané dni: ${daysRead} z ${plan.days}`;
  return optionHtml(id, plan.name, `${plan.about} Asi ${formatReadingTime(dailyLength(id))} denne.`, status);
}

/** Back to the settings or to reading if the user came from there. */
const parent = () =>
  ['settings', 'home'].includes(session.pageBeforePlans) ? session.pageBeforePlans : 'progress';

export const plansPage = {
  tab: 'progress',
  parent,
  keepsScroll: true,
  html: () => `${subpageTitle('Plán čítania', 'leave-plans')}
    <div class="pick">${optionHtml('', 'Voľné čítanie', 'Čítaš, čo chceš, bez denného rozpisu.')}${Object.entries(PLANS).map(planHtml).join('')}</div>
    <button class="go main" data-start-reading>${state.planId ? 'Čítať dnešnú časť' : 'Čítať'}</button>
    <p class="empty hint">Plán môžeš kedykoľvek zmeniť, postup v každom ti ostane. Vynechaný deň nedobiehaš.</p>`,
};

export const planActions = {
  plans: () => openPage('plans'),
  leavePlans: () => openPage(parentOf('plans')),
  plan(id) {
    const previous = state.planId;
    if (id) {
      const progress = state.planProgress[id];
      const isFinished = progress && progress.day >= PLANS[id].days;
      // choosing a finished plan again starts it from the beginning
      if (!progress || (isFinished && previous !== id)) state.planProgress[id] = newPlanProgress();
    }
    state.planId = id;
    session.isReadingAhead = false;
    save();
    if (previous !== id) {
      if (id) readPlan();
      else readFreely(freeReadingCard());
    }
    openPage('plans');
  },
  startReading() {
    openPage('home');
    if (state.planId && session.mode !== 'plan') readPlan();
  },
  /** Unlike startReading() it always returns to the place where the portion was left. */
  todayPortion() {
    openPage('home');
    if (state.planId) readPlan();
  },
};
