import { $ } from './dom.js';
import { animate } from './motion.js';

const VISIBLE_MS = 2200;
let timer = 0;

/** Short message at the top of the screen. */
export function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.hidden = false;
  const frames = [
    { transform: 'translate(-50%,-18px) scale(.94)', opacity: 0 },
    { transform: 'translate(-50%,0)', opacity: 1 },
  ];
  animate(element, frames, 280);
  clearTimeout(timer);
  timer = setTimeout(() => (element.hidden = true), VISIBLE_MS);
}
