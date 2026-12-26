/** Building blocks shared by the motifs. */

const TAU = Math.PI * 2;

/** isLight: the light theme inverts the finished picture, so a few details have to be drawn differently. */
export const art = { isLight: false };

/** Random numbers 0–1 that are always the same for the same seed (mulberry32). */
export function seededRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const hsl = (hue, saturation, lightness, alpha = 1) =>
  `hsla(${hue},${saturation}%,${lightness}%,${alpha})`;

/** Colour of the sun and the moon; it stays bright in the light theme too. */
export const disc = (hue, saturation, lightness) =>
  hsl(hue, saturation, art.isLight ? 100 - lightness : lightness);

/** Soft round light. */
export function glow(ctx, x, y, radius, hue, saturation, lightness, alpha) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, hsl(hue, saturation, lightness, alpha));
  gradient.addColorStop(0.45, hsl(hue, saturation, lightness, alpha * 0.3));
  gradient.addColorStop(1, hsl(hue, saturation, lightness, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
}

/** Random dots as [x, y, radius, phase, speed]; most of them are small. */
export const scatter = (random, count, width, height) =>
  Array.from({ length: count }, () => [
    random() * width,
    random() * height,
    0.4 + Math.pow(random(), 4) * 1.6,
    random() * TAU,
    0.4 + random() * 1.4,
  ]);

/** Draws scattered dots as twinkling stars. */
export function stars(ctx, dots, time, hue, alpha = 1) {
  for (const [x, y, radius, phase, speed] of dots) {
    ctx.fillStyle = hsl(hue, 60, 88, alpha * (0.35 + 0.4 * (0.5 + 0.5 * Math.sin(phase + time * speed))));
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, TAU);
    ctx.fill();
  }
}

/** Starts a path along y = f(x) across the whole width. */
export function traceCurve(ctx, f, width, step) {
  ctx.beginPath();
  for (let x = -4; x <= width + step; x += step) {
    if (x < 0) ctx.moveTo(x, f(x));
    else ctx.lineTo(x, f(x));
  }
}
