/**
 * Haptic feedback.
 *
 * Android has navigator.vibrate. An iPhone (since iOS 26.5) ticks only when a finger really taps a system switch or
 * its label, never from code. Buttons that should tick are therefore covered by a transparent label (`.tic`) of one
 * hidden switch (#tic in index.html), and the label passes the tap on to the button.
 */
import { $, track } from './dom.js';
import { state } from '../state/state.js';

const canVibrate = typeof navigator.vibrate === 'function';
const hasSwitch = 'switch' in HTMLInputElement.prototype;
export const hasHaptics = canVibrate || hasSwitch;

/** Label to be placed right after a button inside a `.tic-wrap` element. */
export const ticLabel = () => '<label class="tic" for="tic" aria-hidden="true"></label>';

let textTapTicks = false;
let lastTick = 0;

/** The text of the cards is a label as well, but only a double tap may tick. */
export const allowTextTick = () => (textTapTicks = true);

/** Vibrates where code may do that. On an iPhone the tapped label has already ticked. */
export function buzz(ms = 12) {
  if (!state.haptics) return;
  if (canVibrate) {
    try {
      navigator.vibrate(ms);
    } catch {
      // blocked by the browser
    }
  } else if (hasSwitch) {
    // iOS before 26.5 also ticks when code clicks the label
    setTimeout(() => {
      if (Date.now() - lastTick <= 300) return;
      lastTick = Date.now();
      $('#ticfree').click();
    }, 0);
  }
}

function coverWithLabel(button) {
  const wrap = document.createElement('div');
  wrap.className = 'tic-wrap';
  button.before(wrap);
  wrap.append(button);
  wrap.insertAdjacentHTML('beforeend', ticLabel());
  wrap.lastChild.onclick = () => button.click();
}

export function initHaptics() {
  // runs after the handler of the button itself
  document.addEventListener('click', (event) => {
    const label = event.target.closest?.('label[for=tic]');
    if (!label) return;
    if (!state.haptics || (label === track && !textTapTicks)) event.preventDefault();
    else lastTick = Date.now();
    textTapTicks = false;
  });

  // In a sheet the action may remove the label, and a removed label does not tick. The action comes right after.
  const onSheetLabel = (event) => {
    const label = event.target.closest?.('#sheet .tic');
    if (!label) return;
    event.stopPropagation();
    if (state.haptics) lastTick = Date.now();
    else event.preventDefault();
    const button = label.previousElementSibling;
    setTimeout(() => button.click(), 0);
  };
  document.addEventListener('click', onSheetLabel, true);

  for (const id of ['#mark', '#share', '#pen', '#listen']) coverWithLabel($(id));
}
