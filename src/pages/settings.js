/** Settings. */
import { applyAppearance } from '../lib/appearance.js';
import { escapeHtml } from '../lib/format.js';
import { buzz, hasHaptics } from '../lib/haptics.js';
import { toast } from '../lib/toast.js';
import { lili } from '../playback/lili.js';
import * as phoneVoice from '../playback/phone-voice.js';
import { redraw } from '../reader/pager.js';
import { session } from '../reader/session.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { PLANS } from '../text/plans.js';
import { listRow, segments, subpageTitle } from './parts.js';
import { openPage } from './router.js';

function voiceHint() {
  if (state.playMode !== 'voice') return 'Tlačidlo prehrávania posúva karty samo podľa dĺžky textu.';
  if (lili) return 'Hlas Lili počíta priamo tvoj telefón. Stiahne sa raz, potom číta aj bez internetu.';
  return 'Karty číta hlas telefónu. Ak nič nepočuješ, vypni tichý režim a pridaj hlasitosť.';
}

function liliRow() {
  if (!lili || state.playMode !== 'voice' || lili.isDownloaded) return '';
  const label = lili.isDownloading ? 'Sťahujem' : 'Stiahnuť hlas Lili';
  return `<div class="list tight"><button data-download-voice><span>${label}</span><em>${Math.round(lili.size / 1e6)} MB</em></button></div>`;
}

const minutes = (n) => [n, `${n} min`];

export const settingsPage = {
  tab: 'progress',
  parent: 'progress',
  keepsScroll: true,
  html() {
    const plan = state.planId ? escapeHtml(PLANS[state.planId].name) : 'Voľné čítanie';
    const modes = [
      ['scroll', 'Len posúvať'],
      ['voice', 'Čítať nahlas'],
    ];
    const paces = [
      [11, 'Pomaly'],
      [15, 'Normálne'],
      [20, 'Rýchlo'],
    ];
    const themes = [
      ['dark', 'Tmavý'],
      ['light', 'Svetlý'],
      ['auto', 'Podľa telefónu'],
    ];
    const onOff = [
      [1, 'Zapnuté'],
      [0, 'Vypnuté'],
    ];
    const pictures = [
      ['all', 'Všade'],
      ['open', 'Na začiatku'],
      ['off', 'Vypnuté'],
    ];
    const sizes = [
      [18, 'Malé'],
      [22, 'Stredné'],
      [25, 'Veľké'],
      [29, 'Najväčšie'],
    ];
    return `${subpageTitle('Nastavenia', 'progress')}
      <h4>Čítanie</h4><div class="list">${listRow('plans', 'Plán čítania', plan)}</div>
      <h4>Denný cieľ</h4>${segments('goal', [5, 10, 15, 20, 30].map(minutes), state.goalMinutes)}
      <h4>Prehrávanie</h4>${segments('play-mode', modes, state.playMode)}
      <div class="tight">${segments('pace', paces, state.playPace)}</div>${liliRow()}
      <p class="empty note-below">${voiceHint()}</p>
      <h4>Vzhľad</h4>${segments('theme', themes, state.theme)}
      ${hasHaptics ? `<h4>Vibrácie</h4>${segments('haptics', onOff, state.haptics)}` : ''}
      <h4>Obrazy kapitol</h4>${segments('pictures', pictures, state.pictures)}
      <p class="empty note-below">Každá kapitola má vlastný obraz podľa toho, o čom sa v nej píše.</p>
      <h4>Veľkosť písma</h4>${segments('font-size', sizes, state.fontSize)}
      <h4>Údaje</h4><div class="list">${listRow('backup', 'Záloha a prenos postupu')}</div>
      <h4>Informácie</h4><div class="list">${listRow('about', 'O aplikácii a zdroje')}</div>`;
  },
};

/** Changes one setting, applies it and shows the page again. */
function change(name, value, apply = () => {}) {
  state[name] = value;
  save();
  apply();
  openPage('settings');
}

async function downloadVoice(button) {
  if (lili.isDownloading) return;
  const label = button.querySelector('span');
  try {
    await lili.download((share) => {
      if (label.isConnected) label.textContent = `Sťahujem ${Math.round(share * 100)} %`;
    });
    state.playMode = 'voice';
    save();
    toast('Hlas Lili je pripravený');
  } catch {
    toast('Stiahnutie zlyhalo, skús to znova');
  }
  if (session.page === 'settings') openPage('settings');
}

export const settingsActions = {
  goal: (value) => change('goalMinutes', +value),
  pace: (value) => change('playPace', +value),
  haptics: (value) => change('haptics', +value, buzz),
  pictures: (value) => change('pictures', value, redraw),
  theme: (value) => change('theme', value, applyAppearance),
  fontSize: (value) =>
    change('fontSize', +value, () => {
      applyAppearance();
      redraw();
    }),
  playMode: (value) =>
    change('playMode', value, () => {
      if (value === 'voice' && !lili) phoneVoice.speakSample();
      else phoneVoice.stop();
    }),
  downloadVoice: (_, button) => downloadVoice(button),
};
