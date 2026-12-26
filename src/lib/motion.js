/** Small animations. All of them are skipped when the user asked the system for reduced motion. */

const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
export const prefersReducedMotion = () => reducedMotion.matches;

export function animate(element, keyframes, duration, options = {}) {
  if (!element?.animate || prefersReducedMotion()) return;
  try {
    element.animate(keyframes, { duration, easing: 'cubic-bezier(.3,1.4,.5,1)', ...options });
  } catch {
    // an unsupported easing must never break the action itself
  }
}

/** Squeezes the element and lets it jump back; feedback for a tapped button. */
export function spring(element, squeeze = 0.7, stretch = 1.25) {
  const frames = [
    { transform: 'scale(1)' },
    { transform: `scale(${squeeze})`, offset: 0.2 },
    { transform: `scale(${stretch})`, offset: 0.55 },
    { transform: 'scale(1)' },
  ];
  animate(element, frames, 420, { easing: 'ease-out' });
}

/** Sparks flying out of the heart. */
export function burst(element) {
  if (prefersReducedMotion()) return;
  const sparks = Array.from(
    { length: 8 },
    (_, i) => `<i style="--a:${i * 45 + 12}deg;--r:${i % 2 ? 25 : 31}px"></i>`,
  );
  const box = document.createElement('span');
  box.className = 'burst';
  box.innerHTML = `<b></b>${sparks.join('')}`;
  element.append(box);
  setTimeout(() => box.remove(), 700);
}
