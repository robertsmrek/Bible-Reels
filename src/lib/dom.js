/** Shared elements of index.html and small DOM helpers. */

export const $ = (selector) => document.querySelector(selector);

export const appElement = $('#app');
/** The whole reading screen, including the buttons over the text. */
export const home = $('#home');
/** Clips the cards; `track` inside it is what moves. */
export const feed = $('#feed');
export const track = $('#space');
/** Every screen other than reading is drawn into this element. */
export const page = $('#page');
/** Bottom panels and the sharing studio. */
export const sheet = $('#sheet');

const HIDDEN_SWITCH_ID = 'tic';

/** True while the user writes into a text field, that is, while the keyboard may be open. */
export function isTyping() {
  const active = document.activeElement;
  return /^(INPUT|TEXTAREA)$/.test(active?.tagName || '') && active.id !== HIDDEN_SWITCH_ID;
}
