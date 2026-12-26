/**
 * Pictures drawn by code. The motif of a chapter comes from its words (tools/pick_motifs.py), the exact shape from a
 * seed, so the same chapter always looks the same.
 */
import { seededRandom } from './brushes.js';
import { MOTIFS } from './motifs.js';

export { art } from './brushes.js';

export const SCENE_COUNT = MOTIFS.length;
export const motifIndex = (name) => MOTIFS.findIndex((motif) => motif.name === name);

/** @returns {(ctx: CanvasRenderingContext2D, time?: number) => void} draws the picture at a time in seconds */
export function drawScene(motif, seed, width, height) {
  const draw = MOTIFS[motif](seededRandom(seed), width, height);
  return (ctx, time = 0) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    draw(ctx, time);
    ctx.restore();
  };
}
