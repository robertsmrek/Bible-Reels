/**
 * The 15 motifs of the pictures.
 *
 * A motif is a function (random, width, height) that prepares its shapes and returns draw(ctx, time). Everything
 * random must come from `random`, in a fixed order, so that a chapter always gets the same picture. The pictures are
 * dark; the light theme inverts them with a CSS filter.
 *
 * To add a motif: write the function, add it to the END of MOTIFS (chapters refer to motifs by number) and to
 * MOTIF_WORDS in tools/pick_motifs.py.
 */
import { art, disc, glow, hsl, scatter, stars, traceCurve } from './brushes.js';

const TAU = Math.PI * 2;
const { sin, cos, PI, abs, min, max, pow } = Math;

/** Sea under the moon. */
function more(random, width, height) {
  const hue = 192 + random() * 30;
  const count = 30;
  const horizon = height * (0.56 + random() * 0.08);
  const moonX = width * (0.62 + random() * 0.24);
  const moonY = height * (0.13 + random() * 0.06);
  const waves = Array.from({ length: count }, () => [random() * TAU, random() * TAU, 0.7 + random() * 0.6]);
  const starDots = scatter(random, 30, width, horizon * 0.8);
  return (ctx, time) => {
    stars(ctx, starDots, time, hue, 0.7);
    glow(ctx, moonX, moonY, width * 0.8, hue, 80, 62, 0.42);
    glow(ctx, moonX, horizon, width * 0.7, hue, 80, 55, 0.3);
    ctx.fillStyle = disc(hue - 150, 60, 93);
    ctx.beginPath();
    ctx.arc(moonX, moonY, width * 0.055, 0, TAU);
    ctx.fill();
    for (let i = 0; i < count; i++) {
      const depth = i / count;
      const y = horizon + pow(depth, 1.5) * (height - horizon) * 1.05;
      const amplitude = 2 + depth * 13;
      const [phase1, phase2, stretch] = waves[i];
      traceCurve(
        ctx,
        (u) =>
          y +
          amplitude * sin((u / width) * (9 - 5 * depth) * stretch + phase1 + time * (0.35 + 0.3 * depth)) +
          amplitude * 0.5 * sin((u / width) * (17 - 8 * depth) + phase2 - time * 0.5),
        width,
        8,
      );
      ctx.lineTo(width + 8, height);
      ctx.lineTo(-4, height);
      ctx.fillStyle = hsl(hue + depth * 14, 85, 7 + 9 * (1 - depth), 0.82);
      ctx.fill();
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      const shineAt = max(0.05, min(0.95, moonX / width));
      gradient.addColorStop(0, hsl(hue, 80, 55, 0.16));
      gradient.addColorStop(shineAt, hsl(hue, 90, 80, 0.85 - 0.35 * depth));
      gradient.addColorStop(1, hsl(hue, 80, 55, 0.16));
      traceCurve(
        ctx,
        (u) =>
          y +
          amplitude * sin((u / width) * (9 - 5 * depth) * stretch + phase1 + time * (0.35 + 0.3 * depth)) +
          amplitude * 0.5 * sin((u / width) * (17 - 8 * depth) + phase2 - time * 0.5),
        width,
        8,
      );
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 0.8 + depth;
      ctx.stroke();
    }
  };
}

/** Night sky with the Milky Way, a constellation and a meteor. */
function hviezdy(random, width, height) {
  const hue = 222 + random() * 46;
  const starDots = scatter(random, 190, width, height);
  const angle = -0.5 - random() * 0.5;
  const milkyWay = [];
  for (let i = 0; i < 230; i++) {
    const along = (random() - 0.5) * 2.4 * height;
    const across = (random() + random() + random() - 1.5) * width * 0.36;
    milkyWay.push([
      width * 0.55 + along * cos(angle) - across * sin(angle),
      height * 0.4 + along * sin(angle) + across * cos(angle),
      0.3 + random() * 0.8,
      random() * TAU,
      1 + random(),
    ]);
  }
  const starCount = 5 + ((random() * 3) | 0);
  const constellation = [];
  let centerX = width * (0.3 + random() * 0.2);
  let centerY = height * (0.1 + random() * 0.05);
  for (let i = 0; i < starCount; i++) {
    constellation.push([centerX, centerY]);
    centerX = max(width * 0.12, min(width * 0.9, centerX + width * (random() * 0.42 - 0.13)));
    centerY += height * (random() * 0.09 - 0.02);
  }
  const meteorDelay = random() * 9;
  return (ctx, time) => {
    for (let i = -2; i < 3; i++)
      glow(
        ctx,
        width * 0.55 + i * height * 0.24 * cos(angle),
        height * 0.4 + i * height * 0.24 * sin(angle),
        width * 0.62,
        hue + i * 14,
        75,
        52,
        0.2,
      );
    stars(ctx, milkyWay, time, hue + 20, 0.75);
    stars(ctx, starDots, time, hue, 1);
    ctx.strokeStyle = hsl(hue, 60, 85, 0.45);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    constellation.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
    ctx.stroke();
    constellation.forEach((p, i) => {
      glow(ctx, p[0], p[1], 15, 46, 90, 80, 0.75);
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p[0], p[1], i ? 1.7 : 2.6, 0, TAU);
      ctx.fill();
    });
    const meteor = (time + meteorDelay) % 11;
    if (meteor < 1 && time > 0.1) {
      const meteorX = width * (1.05 - meteor * 1.1);
      const meteorY = height * (0.06 + meteor * 0.2);
      const gradient = ctx.createLinearGradient(meteorX, meteorY, meteorX + 80, meteorY - 29);
      gradient.addColorStop(0, hsl(46, 90, 92, 1 - meteor));
      gradient.addColorStop(1, hsl(46, 90, 92, 0));
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(meteorX, meteorY);
      ctx.lineTo(meteorX + 80, meteorY - 29);
      ctx.stroke();
    }
  };
}

/** Mountain ranges in mist. */
function hory(random, width, height) {
  const hue = 228 + random() * 70;
  const rangeCount = 5;
  const peaks = (steepness) => {
    let points = [random() * 0.6, random() * 0.6 + 0.2];
    for (let roughness = 0.62; points.length < 130; roughness *= 0.5) {
      const next = [];
      for (let i = 0; i < points.length - 1; i++)
        next.push(points[i], (points[i] + points[i + 1]) / 2 + (random() - 0.42) * roughness * steepness);
      next.push(points.at(-1));
      points = next;
    }
    return points;
  };
  const ranges = Array.from({ length: rangeCount }, (_, i) => {
    const points = peaks(1.15 - 0.1 * i);
    const base = height * (0.6 + i * 0.095);
    const peakHeight = height * (0.17 - 0.02 * i);
    return points.map((v, j) => [(j / (points.length - 1)) * width, base - peakHeight * v]);
  });
  const starDots = scatter(random, 90, width, height * 0.5);
  const sunX = width * (0.2 + random() * 0.6);
  return (ctx, time) => {
    stars(ctx, starDots, time, hue);
    glow(ctx, sunX, height * 0.53, width * 1.05, hue + 88, 85, 60, 0.55);
    glow(ctx, sunX, height * 0.53, width * 0.4, hue + 125, 95, 72, 0.4);
    ranges.forEach((points, i) => {
      const depth = i / (rangeCount - 1);
      const traceRidge = () => {
        ctx.beginPath();
        points.forEach(([u, v], j) => (j ? ctx.lineTo(u, v) : ctx.moveTo(u, v)));
      };
      traceRidge();
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      const gradient = ctx.createLinearGradient(0, height * (0.42 + i * 0.09), 0, height * (0.7 + i * 0.09));
      gradient.addColorStop(0, hsl(hue + 34 * (1 - depth), 36, 31 - 26 * depth));
      gradient.addColorStop(1, hsl(hue + 60 * (1 - depth), 34, 20 - 17 * depth));
      ctx.fillStyle = gradient;
      ctx.fill();
      traceRidge();
      ctx.strokeStyle = hsl(hue + 105 * (1 - depth), 85, 82, 0.75 - 0.5 * depth);
      ctx.lineWidth = 1;
      ctx.stroke();
      if (i < 4)
        glow(
          ctx,
          width * (0.5 + 0.4 * sin(time * 0.05 + i * 2)),
          height * (0.68 + i * 0.085),
          width * 0.6,
          hue + 50,
          40,
          62,
          0.1,
        );
    });
  };
}

/** Dunes with blowing sand. */
function pust(random, width, height) {
  const hue = 26 + random() * 14;
  const duneCount = 5;
  const sunX = width * (0.74 + random() * 0.16);
  const sunY = height * (0.2 + random() * 0.08);
  const starDots = scatter(random, 36, width, height * 0.4);
  const dunes = Array.from({ length: duneCount }, (_, i) => {
    const phase1 = random() * TAU;
    const phase2 = random() * TAU;
    const waviness = 0.6 + random() * 0.7;
    const base = height * (0.58 + i * 0.095);
    return (u) =>
      base +
      height * 0.045 * sin((u / width) * PI * waviness * 1.6 + phase1) +
      height * 0.014 * sin((u / width) * PI * 3 + phase2);
  });
  const sand = scatter(random, 70, width, height * 0.5);
  return (ctx, time) => {
    stars(ctx, starDots, time, hue + 10, 0.6);
    glow(ctx, sunX, sunY, width * 0.9, hue, 95, 55, 0.55);
    glow(ctx, sunX, height * 0.55, width * 0.8, hue, 95, 50, 0.25);
    ctx.fillStyle = disc(hue + 12, 95, 80);
    ctx.beginPath();
    ctx.arc(sunX, sunY, width * 0.085, 0, TAU);
    ctx.fill();
    dunes.forEach((dune, i) => {
      const depth = i / (duneCount - 1);
      traceCurve(ctx, dune, width, 5);
      ctx.lineTo(width + 5, height);
      ctx.lineTo(-4, height);
      const gradient = ctx.createLinearGradient(sunX, height * 0.5, width - sunX, height);
      gradient.addColorStop(0, hsl(hue, 80, 42 - 26 * depth));
      gradient.addColorStop(1, hsl(hue - 14, 80, 11 - 6 * depth));
      ctx.fillStyle = gradient;
      ctx.fill();
      for (let j = 0; j < 7; j++) {
        traceCurve(
          ctx,
          (u) => dune(u) + j * (5 + 4 * depth) + 2.5 * sin((u / width) * 11 + j * 0.7 + time * 0.2),
          width,
          7,
        );
        ctx.strokeStyle = hsl(hue + 10, 95, 74, (0.42 - 0.055 * j) * (1 - 0.5 * depth));
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    });
    for (const [u, v, phase2, phase1, dune] of sand) {
      const X = ((u + time * (14 + dune * 16)) % (width + 20)) - 10;
      ctx.fillStyle = hsl(hue + 14, 90, 80, 0.5);
      ctx.fillRect(X, height * 0.55 + v * 0.8 + 4 * sin(time + phase1), 1 + phase2, 0.9);
    }
  };
}

/** Fire with sparks. */
function ohen(random, width, height) {
  const hue = 12 + random() * 12;
  const centerX = width * (0.42 + random() * 0.2);
  const sparks = Array.from({ length: 130 }, () => [
    random() * 2 - 1,
    random(),
    0.07 + random() * 0.13,
    random() * TAU,
    0.6 + pow(random(), 3) * 2.4,
  ]);
  const flames = Array.from({ length: 34 }, () => [
    (random() + random() - 1) * 0.75,
    0.1 + random() * 0.24,
    random() * TAU,
    0.6 + random(),
  ]);
  return (ctx, time) => {
    glow(ctx, centerX, height * 1.02, height * 0.62, hue, 95, 50, 0.75);
    glow(ctx, centerX, height * 1.02, height * 0.32, hue + 24, 100, 60, 0.7);
    ctx.globalCompositeOperation = 'lighter';
    for (const [u, l, p, f] of flames) {
      const b = centerX + u * width;
      const hh = height * l * (1 - abs(u) * 0.7) * (0.88 + 0.12 * sin(time * 2 * f + p));
      const s = 9 * sin(time * 1.3 * f + p);
      const q = width * 0.075;
      ctx.beginPath();
      ctx.moveTo(b - q, height);
      ctx.bezierCurveTo(
        b - q * 1.3,
        height - hh * 0.45,
        b + s - q * 0.2,
        height - hh * 0.6,
        b + s * 2,
        height - hh,
      );
      ctx.bezierCurveTo(b + s + q * 0.5, height - hh * 0.55, b + q * 1.3, height - hh * 0.4, b + q, height);
      const gradient = ctx.createLinearGradient(0, height, 0, height - hh);
      gradient.addColorStop(0, hsl(hue + 22, 100, 52, 0.17));
      gradient.addColorStop(0.5, hsl(hue + 6, 100, 46, 0.13));
      gradient.addColorStop(1, hsl(hue - 8, 100, 42, 0));
      ctx.fillStyle = gradient;
      ctx.fill();
    }
    for (const [u, v, s, p, q] of sparks) {
      const k = (v + time * s) % 1;
      const X = centerX + u * width * 0.55 * (0.4 + k) + 16 * sin(k * 9 + p);
      const Y = height * (1 - k * 1.02);
      ctx.fillStyle = hsl(hue + 30 * (1 - k), 100, 68, pow(1 - k, 0.8));
      ctx.beginPath();
      ctx.arc(X, Y, q * (1 - k * 0.5), 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Rays of light. */
function svetlo(random, width, height) {
  const hue = 36 + random() * 16;
  const centerX = width * (0.55 + random() * 0.3);
  const centerY = height * (0.13 + random() * 0.06);
  const rays = Array.from({ length: 84 }, (_, i) => [
    (i / 84) * TAU + random() * 0.05,
    0.35 + pow(random(), 2) * 0.85,
    0.006 + random() * 0.028,
    random() * TAU,
  ]);
  const dust = scatter(random, 60, width, height);
  return (ctx, time) => {
    ctx.globalCompositeOperation = 'lighter';
    for (const [angle, reach, halfWidth, phase] of rays) {
      const rayAngle = angle + time * 0.012;
      const rayLength = height * reach * (0.93 + 0.07 * sin(time * 0.7 + phase));
      const gradient = ctx.createRadialGradient(centerX, centerY, width * 0.06, centerX, centerY, rayLength);
      gradient.addColorStop(0, hsl(hue, 95, 72, 0.42));
      gradient.addColorStop(0.4, hsl(hue - 8, 90, 56, 0.14));
      gradient.addColorStop(1, hsl(hue - 14, 90, 50, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(
        centerX + rayLength * cos(rayAngle - halfWidth),
        centerY + rayLength * sin(rayAngle - halfWidth),
      );
      ctx.lineTo(
        centerX + rayLength * cos(rayAngle + halfWidth),
        centerY + rayLength * sin(rayAngle + halfWidth),
      );
      ctx.fill();
    }
    if (!art.isLight) {
      glow(ctx, centerX, centerY, width * 0.85, hue - 6, 95, 58, 0.5);
      glow(ctx, centerX, centerY, width * 0.24, hue + 8, 100, 88, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (art.isLight) {
      glow(ctx, centerX, centerY, width * 0.5, hue, 60, 4, 1);
      glow(ctx, centerX, centerY, width * 0.24, hue, 60, 2, 1);
    }
    stars(ctx, dust, time, hue, 0.55);
  };
}

/** Rain with ripples. */
function dazd(random, width, height) {
  const hue = 208 + random() * 24;
  const drops = Array.from({ length: 200 }, () => [random() * 1.3, random(), 0.35 + random() * 0.65]);
  const clouds = Array.from({ length: 16 }, () => [
    random() * width,
    random() * height * 0.13,
    width * (0.24 + random() * 0.26),
    random() * TAU,
  ]);
  const ripples = Array.from({ length: 16 }, () => [
    random() * width,
    height * (0.8 + random() * 0.19),
    random(),
    0.25 + random() * 0.3,
  ]);
  return (ctx, time) => {
    for (const [u, v, q, p] of clouds) glow(ctx, u + 9 * sin(time * 0.12 + p), v, q, hue, 35, 64, 0.23);
    ctx.lineCap = 'round';
    for (const [u, v, z] of drops) {
      const Y = (((v + time * 0.55 * z) % 1.1) - 0.05) * height;
      const X = u * width - Y * 0.16;
      const l = 12 + 26 * z;
      ctx.strokeStyle = hsl(hue, 75, 82, 0.1 + 0.42 * z * z);
      ctx.lineWidth = 0.5 + z * 0.8;
      ctx.beginPath();
      ctx.moveTo(X, Y);
      ctx.lineTo(X - l * 0.16, Y + l);
      ctx.stroke();
    }
    for (const [u, v, p, s] of ripples) {
      const k = (p + time * s) % 1;
      ctx.strokeStyle = hsl(hue, 75, 82, 0.6 * (1 - k));
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(u, v, 4 + k * 32, 1.4 + k * 9, 0, 0, TAU);
      ctx.stroke();
    }
  };
}

/** Tree with falling petals. */
function strom(random, width, height) {
  const hue = 88 + random() * 60;
  const branches = [];
  const leaves = [];
  const trunkX = width * (0.62 + random() * 0.16);
  (function gradient(X, Y, a, l, d) {
    const X2 = X + l * cos(a);
    const Y2 = Y + l * sin(a);
    branches.push([X, Y, X2, Y2, d]);
    if (d <= 0 || l < 5) {
      leaves.push([X2, Y2, 1.2 + random() * 2.6, random() * TAU, random()]);
      return;
    }
    const count = random() < 0.3 ? 3 : 2;
    for (let i = 0; i < count; i++)
      gradient(
        X2,
        Y2,
        a + (i - (count - 1) / 2) * (0.55 + random() * 0.35) + (random() - 0.5) * 0.3,
        l * (0.7 + random() * 0.16),
        d - 1,
      );
    if (d < 4) leaves.push([X2, Y2, 1 + random() * 2, random() * TAU, random()]);
  })(trunkX, height * 0.99, -PI / 2 - 0.06, height * 0.15, 8);
  const petals = scatter(random, 20, width, height);
  return (ctx, time) => {
    glow(ctx, trunkX, height * 0.52, width * 0.95, hue, 60, 44, 0.4);
    ctx.lineCap = 'round';
    const sway = (X, Y) => X + ((height - Y) / height) * 5 * sin(time * 0.6 + Y / 90);
    for (const [a, b, c, d, e] of branches) {
      ctx.strokeStyle = hsl(hue - 40, 34, 30 + (8 - e) * 5, 0.95);
      ctx.lineWidth = max(0.6, pow(e, 1.55) * 0.42);
      ctx.beginPath();
      ctx.moveTo(sway(a, b), b);
      ctx.lineTo(sway(c, d), d);
      ctx.stroke();
    }
    for (const [a, b, q, p, k] of leaves) {
      ctx.fillStyle =
        k > 0.93
          ? hsl(18, 95, 62, 0.95)
          : hsl(hue + k * 30 - 10, 72, 46 + k * 28, 0.5 + 0.3 * sin(time * 0.8 + p));
      ctx.beginPath();
      ctx.arc(sway(a, b), b, q, 0, TAU);
      ctx.fill();
    }
    for (const [a, b, q, p, f] of petals) {
      ctx.fillStyle = hsl(hue + 15, 75, 66, 0.6);
      ctx.beginPath();
      ctx.arc((a + 22 * sin(time * 0.4 + p) + width) % width, (b + time * 9 * f) % height, q + 0.5, 0, TAU);
      ctx.fill();
    }
  };
}

/** Field of grain. */
function obilie(random, width, height) {
  const hue = 38 + random() * 10;
  const count = 105;
  const stalks = Array.from({ length: count }, (_, i) => [
    random() * 1.1 * width - width * 0.05,
    0.24 + random() * 0.17 + (0.09 * i) / count,
    random() * TAU,
    i / count,
  ]);
  const sunX = width * (0.2 + random() * 0.6);
  return (ctx, time) => {
    glow(ctx, sunX, height * 0.55, width * 0.95, hue - 8, 92, 54, 0.5);
    ctx.lineCap = 'round';
    for (const [u, l, p, z] of stalks) {
      const layers = height * l;
      const b = (17 + 13 * sin(time * 0.8 + (u / width) * 4)) * (0.6 + 0.6 * z) + 6 * sin(time * 1.7 + p);
      const tx = u + b;
      const ty = height - layers;
      ctx.strokeStyle = hsl(hue, 65, 24 + 34 * z, 0.45 + 0.5 * z);
      ctx.lineWidth = 0.6 + z * 0.7;
      ctx.beginPath();
      ctx.moveTo(u, height);
      ctx.quadraticCurveTo(u, height - layers * 0.6, tx, ty);
      ctx.stroke();
      ctx.fillStyle = hsl(hue + 4, 88, 38 + 32 * z, 0.5 + 0.5 * z);
      const a = 0.12 + b * 0.018;
      for (let j = 0; j < 6; j++)
        for (const s of [-1, 1]) {
          const q = j * 5 * (0.6 + 0.5 * z);
          ctx.beginPath();
          ctx.ellipse(
            tx + sin(a) * -q + s * 2.1,
            ty + q * cos(a),
            1.4 * (0.6 + 0.5 * z),
            3.5 * (0.6 + 0.5 * z),
            a + s * 0.42,
            0,
            TAU,
          );
          ctx.fill();
        }
    }
  };
}

/** Row of arches with light at the end. */
function chram(random, width, height) {
  const hue = 268 + random() * 40;
  const archCount = 9 + ((random() * 4) | 0);
  const centerX = width * (0.54 + random() * 0.14);
  const isPointed = random() < 0.5;
  return (ctx, time) => {
    const floorY = height * 1.0;
    const traceArch = (k) => {
      const W = width * (0.105 + 0.6 * k);
      const Y = height * (0.735 - 0.6 * k);
      ctx.beginPath();
      ctx.moveTo(centerX - W, floorY);
      ctx.lineTo(centerX - W, Y + W);
      if (isPointed) {
        ctx.quadraticCurveTo(centerX - W, Y + W * 0.25, centerX, Y - W * 0.25);
        ctx.quadraticCurveTo(centerX + W, Y + W * 0.25, centerX + W, Y + W);
      } else ctx.arc(centerX, Y + W, W, PI, 0);
      ctx.lineTo(centerX + W, floorY);
    };
    glow(ctx, centerX, height * 0.68, width * 0.85, hue, 65, 50, 0.34);
    for (let i = archCount; i >= 0; i--) {
      const k = pow(i / archCount, 1.25);
      traceArch(k);
      ctx.fillStyle = hsl(hue + 20 * (1 - k), 55, 3 + 13 * (1 - k), 0.5);
      ctx.fill();
      ctx.strokeStyle = hsl(
        hue + 110 * pow(1 - k, 2.2),
        80,
        72,
        0.2 + 0.68 * (1 - k) * (0.86 + 0.14 * sin(time * 0.9 - i * 0.8)),
      );
      ctx.lineWidth = 0.8 + 1.1 * (1 - k);
      ctx.stroke();
    }
    traceArch(0);
    const gradient = ctx.createLinearGradient(0, height * 0.72, 0, height);
    gradient.addColorStop(0, hsl(42, 95, 78, 0.95));
    gradient.addColorStop(1, hsl(28, 90, 45, 0.55));
    ctx.fillStyle = gradient;
    ctx.fill();
    glow(ctx, centerX, height * 0.82, width * 0.5, 38, 95, 62, 0.5);
  };
}

/** Spears and embers. */
function kopije(random, width, height) {
  const hue = 352 + random() * 14;
  const count = 52;
  const spears = Array.from({ length: count }, (_, i) => [
    ((i + random() * 0.8) / count) * 1.15 * width - width * 0.07,
    0.3 + pow(random(), 1.6) * 0.32,
    (random() - 0.5) * 0.14,
    random(),
    random() * TAU,
  ]).sort((a, b) => a[3] - b[3]);
  const embers = scatter(random, 46, width, height);
  return (ctx, time) => {
    glow(ctx, width * 0.5, height * 0.78, width * 1.05, hue, 85, 42, 0.5);
    glow(ctx, width * 0.7, height * 0.6, width * 0.5, hue + 24, 90, 50, 0.28);
    for (const [u, l, a, z, p] of spears) {
      const A = a + 0.012 * sin(time * 0.9 + p);
      const layers = height * l;
      const tx = u + layers * sin(A);
      const ty = height - layers * cos(A);
      const gradient = ctx.createLinearGradient(tx, ty, u, height);
      gradient.addColorStop(0, hsl(hue + 14, 60, 40 + 42 * z, 0.95));
      gradient.addColorStop(1, hsl(hue, 70, 14, 0.3));
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 0.8 + 1.3 * z;
      ctx.beginPath();
      ctx.moveTo(u, height);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      const q = 2.4 + 2.8 * z;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(A);
      ctx.fillStyle = hsl(hue + 18, 65, 50 + 38 * z);
      ctx.beginPath();
      ctx.moveTo(0, -q * 4.4);
      ctx.lineTo(q, 0);
      ctx.lineTo(0, q * 1.1);
      ctx.lineTo(-q, 0);
      ctx.fill();
      ctx.restore();
    }
    for (const [a, b, q, p, f] of embers) {
      ctx.fillStyle = hsl(hue + 20, 95, 64, 0.6);
      ctx.beginPath();
      ctx.arc(a + 9 * sin(time * 0.5 + p), (((b - time * 11 * f) % height) + height) % height, q, 0, TAU);
      ctx.fill();
    }
  };
}

/** Vibrating strings. */
function struny(random, width, height) {
  const hue = 286 + random() * 60;
  const count = 26;
  const strings = Array.from({ length: count }, () => [
    1 + ((random() * 3) | 0),
    random() * TAU,
    0.5 + random(),
  ]);
  const middleY = height * (0.7 + random() * 0.06);
  const amplitude = height * 0.15;
  const phase0 = random() * TAU;
  return (ctx, time) => {
    glow(ctx, width * 0.5, middleY, width * 0.85, hue, 75, 46, 0.36);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const [k, p, s] = strings[i];
      const d = i / count - 0.5;
      traceCurve(
        ctx,
        (u) => {
          const e = pow(sin(PI * max(0, min(1, u / width))), 1.4);
          return (
            middleY +
            d * height * 0.06 +
            e *
              amplitude *
              (sin((u / width) * TAU * 1.15 + phase0 + d * 2.8 + time * 0.35) * 0.72 +
                0.34 * sin((u / width) * TAU * k + p + time * s))
          );
        },
        width,
        6,
      );
      ctx.strokeStyle = hsl(hue + d * 110, 88, 68, 0.5);
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  };
}

/** Streams of wind. */
function vietor(random, width, height) {
  const hue = 166 + random() * 34;
  const seeds = Array.from({ length: 120 }, () => [
    random() * 1.3 - 0.15,
    random(),
    random(),
    0.4 + random() * 0.6,
  ]);
  const freq = 1.2 + random() * 1.4;
  const phase1 = random() * TAU;
  const phase2 = random() * TAU;
  const flowAngle = (u, v) => sin(u * freq * 2.1 + phase1) * 1.1 + cos(v * 2.7 + phase2 + u) * 0.9 - 0.35;
  const streams = seeds.map(([u, v, p, q]) => {
    const Q = [[u * width, v * height]];
    let X = u;
    let Y = v;
    for (let i = 0; i < 46; i++) {
      const f = flowAngle(X, Y);
      X += 0.017 * cos(f);
      Y += 0.0085 * sin(f);
      Q.push([X * width, Y * height]);
    }
    return [Q, p, q];
  });
  return (ctx, time) => {
    glow(ctx, width * 0.6, height * 0.28, width * 0.95, hue, 72, 42, 0.32);
    glow(ctx, width * 0.25, height * 0.88, width * 0.8, hue + 34, 72, 42, 0.32);
    ctx.lineCap = 'round';
    for (const [Q, p, q] of streams) {
      ctx.strokeStyle = hsl(hue + q * 34, 62, 62, 0.14);
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      Q.forEach((e, i) => (i ? ctx.lineTo(...e) : ctx.moveTo(...e)));
      ctx.stroke();
      const k = (((p + time * 0.09 * q) % 1) * Q.length) | 0;
      const m = min(Q.length - 1, k + 13);
      if (m - k > 1) {
        const gradient = ctx.createLinearGradient(...Q[k], ...Q[m]);
        gradient.addColorStop(0, hsl(hue + q * 34, 85, 74, 0));
        gradient.addColorStop(1, hsl(hue + q * 34, 90, 84, 0.85 * q));
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = k; i <= m; i++) i === k ? ctx.moveTo(...Q[i]) : ctx.lineTo(...Q[i]);
        ctx.stroke();
      }
    }
  };
}

/** Cross of light. */
function kriz(random, width, height) {
  const centerX = width * 0.68;
  const centerY = height * 0.36;
  const starDots = scatter(random, 80, width, height);
  return (ctx, time) => {
    const pulse = 0.94 + 0.06 * sin(time * 0.6);
    stars(ctx, starDots, time, 30, 0.45);
    glow(ctx, centerX, centerY, width * 1.05, 14, 92, 42, 0.5 * pulse);
    glow(ctx, centerX, centerY, width * 0.42, 40, 100, 70, 0.6 * pulse);
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, hsl(40, 100, 80, 0));
    gradient.addColorStop(0.2, hsl(42, 100, 88, 0.95));
    gradient.addColorStop(0.42, hsl(44, 100, 95));
    gradient.addColorStop(1, hsl(22, 95, 52, 0.1));
    ctx.fillStyle = gradient;
    ctx.fillRect(centerX - 3.5, 0, 7, height);
    const crossbeam = ctx.createLinearGradient(centerX - width * 0.36, 0, centerX + width * 0.36, 0);
    crossbeam.addColorStop(0, hsl(30, 100, 75, 0));
    crossbeam.addColorStop(0.5, hsl(44, 100, 95));
    crossbeam.addColorStop(1, hsl(30, 100, 75, 0));
    ctx.fillStyle = crossbeam;
    ctx.fillRect(centerX - width * 0.36, centerY - 3.5, width * 0.72, 7);
  };
}

/** Growth rings. */
function kruhy(random, width, height) {
  const hue = [24, 44, 190, 320, 150][(random() * 5) | 0] + random() * 18;
  const centerX = width * (0.66 + random() * 0.24);
  const centerY = height * (0.76 + random() * 0.12);
  const harmonics = Array.from({ length: 5 }, (_, i) => [i + 2, random() * TAU, 0.045 / (1 + i * 0.4)]);
  const count = 34;
  const rings = Array.from({ length: count }, () => [random(), random() * TAU, 0.35 + random() * 1.5]);
  return (ctx, time) => {
    glow(ctx, centerX, centerY, width * 0.95, hue, 72, 42, 0.4);
    for (let i = 1; i <= count; i++) {
      const radius = width * 0.036 * i;
      const [tint, , boldness] = rings[i - 1];
      ctx.beginPath();
      for (let j = 0; j <= 90; j++) {
        const u = (j / 90) * TAU;
        let q = 1;
        for (const [k, p, m] of harmonics) q += m * sin(k * u + p + i * 0.055 + time * 0.05);
        const X = centerX + radius * q * cos(u);
        const Y = centerY + radius * q * sin(u);
        j ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
      }
      ctx.strokeStyle = hsl(
        hue + tint * 18,
        76,
        48 + tint * 28,
        (0.8 - (0.62 * i) / count) * (0.7 + 0.3 * sin(time * 0.8 - i * 0.35)),
      );
      ctx.lineWidth = 0.6 + boldness * 1.1;
      ctx.stroke();
    }
    glow(ctx, centerX, centerY, width * 0.1, hue + 15, 95, 82, 0.9);
  };
}

/** Chapters store the index of their motif as one hexadecimal digit, so the order must not change. */
export const MOTIFS = [
  more,
  hviezdy,
  hory,
  pust,
  ohen,
  svetlo,
  dazd,
  strom,
  obilie,
  chram,
  kopije,
  struny,
  vietor,
  kriz,
  kruhy,
];
