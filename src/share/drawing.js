/** Draws the shared picture on a canvas. */
import { art, drawScene } from '../art/scenes.js';
import { FONTS, RATIOS } from './options.js';

/**
 * @typedef {{verse: number, text: string, number: string}} SharedVerse
 * @typedef {{color: string, kind: 'ink'|'mark'}} WordPaint  coloured letters or a highlighter
 * @typedef {{text: string, width: number, x: number, key?: string, isNumber?: boolean}} Word
 * @typedef {{words: Word[], width: number, endsVerse?: boolean}} Line
 * @typedef {{key: string, x: number, y: number, width: number, height: number}} WordBox  for painting by touch
 */

export const PICTURE_WIDTH = 1080;
const SIDE_MARGIN = 100;
const TEXT_WIDTH = PICTURE_WIDTH - 2 * SIDE_MARGIN;
const LINE_HEIGHT = 1.4;
const VERSE_GAP = 0.4;
const MIN_FONT_SIZE = 22;
const REFERENCE_SPACE = 90;
const SCENE_SCALE = 2.5;
const SINGLE_LETTER = /^[„(]?[aikosuvz]$/i;

/** 0 = black, 1 = white */
const brightnessOf = (color) => {
  const rgb = parseInt(color.slice(1), 16);
  return (0.299 * (rgb >> 16) + 0.587 * ((rgb >> 8) & 255) + 0.114 * (rgb & 255)) / 255;
};
const fontOf = (style, size, weight = 600) => `${weight} ${size}px ${FONTS[style.font].family}`;

/** Breaks the verses into lines. A single-letter word sticks to the next one. */
function layOutLines(context, verses, style, fontSize) {
  context.font = fontOf(style, fontSize);
  const space = context.measureText(' ').width;
  /** @type {Line[]} */
  const lines = [];

  for (const { verse, text, number } of verses) {
    let wordIndex = 0;
    text.split('\n').forEach((row, rowIndex) => {
      let line = { words: [], width: 0 };
      let group = []; // words that must stay on one line

      const addGroup = () => {
        if (!group.length) return;
        const groupWidth = group.reduce((sum, word) => sum + word.width, 0) + space * (group.length - 1);
        if (line.words.length && line.width + space + groupWidth > TEXT_WIDTH) {
          lines.push(line);
          line = { words: [], width: 0 };
        }
        for (const word of group) {
          const previous = line.words.at(-1);
          const gap = previous?.isNumber ? 0.45 : word.isNumber ? 0.6 : 1;
          word.x = previous ? line.width + space * gap : 0;
          line.words.push(word);
          line.width = word.x + word.width;
        }
        group = [];
      };

      if (rowIndex === 0 && style.nums && number) {
        context.font = fontOf(style, fontSize * 0.55);
        group.push({ text: number, isNumber: true, width: context.measureText(number).width });
        context.font = fontOf(style, fontSize);
      }
      for (const word of row.split(' ').filter(Boolean)) {
        group.push({ text: word, key: `${verse}:${wordIndex++}`, width: context.measureText(word).width });
        if (!SINGLE_LETTER.test(word)) addGroup();
      }
      addGroup();
      if (line.words.length) lines.push(line);
    });
    if (lines.length) lines.at(-1).endsVerse = true;
  }
  return { lines, space };
}

const lineAdvance = (line, fontSize) => fontSize * (LINE_HEIGHT + (line.endsVerse ? VERSE_GAP : 0));
const heightOf = (lines, fontSize) =>
  lines.reduce((sum, line) => sum + lineAdvance(line, fontSize), 0) - fontSize * VERSE_GAP;

/** The largest font with which everything fits. */
function fitLayout(context, verses, style, availableHeight) {
  let fontSize = Math.round((RATIOS[style.ratio].fontSize * style.size) / 100);
  for (;;) {
    const layout = layOutLines(context, verses, style, fontSize);
    const fits =
      heightOf(layout.lines, fontSize) <= availableHeight &&
      layout.lines.every((line) => line.width <= TEXT_WIDTH);
    if (fits || fontSize <= MIN_FONT_SIZE) return { ...layout, fontSize };
    fontSize -= 2;
  }
}

/** Remembers the last picture, so that it is not drawn again while the user changes the text. */
export function createBackground() {
  const canvas = document.createElement('canvas');
  let drawnKey = '';
  return {
    draw(context, { motif, seed }, height, brightness) {
      context.fillStyle = '#000';
      context.fillRect(0, 0, PICTURE_WIDTH, height);
      const key = [motif, seed, height].join();
      if (drawnKey !== key) {
        drawnKey = key;
        canvas.width = PICTURE_WIDTH;
        canvas.height = height;
        const wasLight = art.isLight;
        art.isLight = false; // the shared picture is always the dark one
        try {
          const own = canvas.getContext('2d');
          own.scale(SCENE_SCALE, SCENE_SCALE);
          drawScene(motif, seed, PICTURE_WIDTH / SCENE_SCALE, height / SCENE_SCALE)(own, 2);
        } catch {
          // black background is fine
        }
        art.isLight = wasLight;
      }
      context.globalAlpha = brightness;
      context.drawImage(canvas, 0, 0);
      context.globalAlpha = 1;
    },
    release: () => (canvas.width = 0),
  };
}

/** Highlighter behind a word; it continues to the next word of the same colour. */
function drawHighlight(context, word, next, paints, x, baseline, fontSize) {
  const { color } = paints.get(word.key);
  const nextPaint = next && !next.isNumber && paints.get(next.key);
  const continues = nextPaint?.kind === 'mark' && nextPaint.color === color;
  const width = continues ? next.x - word.x : word.width + fontSize * 0.2;
  context.fillStyle = color;
  context.fillRect(x - fontSize * 0.1, baseline - fontSize * 0.86, width + 0.5, fontSize * 1.14);
}

/** Coloured letters: the punctuation around the word keeps the colour of the text. */
function drawInkedWord(context, text, color, textColor, x, baseline) {
  const [, before, core, after] = text.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);
  for (const [piece, pieceColor] of [
    [before, textColor],
    [core, color],
    [after, textColor],
  ]) {
    if (!piece) continue;
    context.fillStyle = pieceColor;
    context.fillText(piece, x, baseline);
    x += context.measureText(piece).width;
  }
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{verses: SharedVerse[], reference: string, style: object, picture: {motif: number, seed: number},
 *   paints: Map<string, WordPaint>, background: ReturnType<typeof createBackground>}} content
 * @returns {WordBox[]}
 */
export function drawPicture(canvas, { verses, reference, style, picture, paints, background }) {
  const { height, margin } = RATIOS[style.ratio];
  const context = canvas.getContext('2d');
  if (canvas.width !== PICTURE_WIDTH || canvas.height !== height) {
    canvas.width = PICTURE_WIDTH;
    canvas.height = height;
  }
  context.clearRect(0, 0, PICTURE_WIDTH, height);
  if (style.bg === 'art') background.draw(context, picture, height, style.dim / 100);
  else if (style.bg !== 'none') {
    context.fillStyle = style.bg;
    context.fillRect(0, 0, PICTURE_WIDTH, height);
  }

  const isBackgroundLight = style.bg.startsWith('#') && brightnessOf(style.bg) > 0.6;
  const textColor = style.ink !== 'auto' ? style.ink : isBackgroundLight ? '#111111' : '#ffffff';
  const setShadow = (on) => {
    context.shadowColor = on && style.bg === 'art' ? 'rgba(0,0,0,.85)' : 'transparent';
    context.shadowBlur = on && style.bg === 'art' ? 24 : 0;
  };
  context.textBaseline = 'alphabetic';

  const availableHeight = height - 2 * margin - (style.ref ? REFERENCE_SPACE : 0);
  const { lines, space, fontSize } = fitLayout(context, verses, style, availableHeight);
  const boxes = [];
  let baseline = margin + (availableHeight - heightOf(lines, fontSize)) / 2 + fontSize * 1.02;

  for (const line of lines) {
    const left = style.align === 'center' ? (PICTURE_WIDTH - line.width) / 2 : SIDE_MARGIN;
    setShadow(false);
    line.words.forEach((word, i) => {
      if (word.isNumber) return;
      const x = left + word.x;
      boxes.push({
        key: word.key,
        x: x - space / 2,
        y: baseline - fontSize * 1.02,
        width: word.width + space,
        height: fontSize * LINE_HEIGHT,
      });
      if (paints.get(word.key)?.kind === 'mark') {
        drawHighlight(context, word, line.words[i + 1], paints, x, baseline, fontSize);
      }
    });

    for (const word of line.words) {
      const paint = paints.get(word.key);
      const x = left + word.x;
      setShadow(paint?.kind !== 'mark');
      if (word.isNumber) {
        context.font = fontOf(style, fontSize * 0.55);
        context.fillStyle = textColor;
        context.globalAlpha = 0.6;
        context.fillText(word.text, x, baseline - fontSize * 0.32);
        context.globalAlpha = 1;
        continue;
      }
      context.font = fontOf(style, fontSize);
      if (paint?.kind === 'ink') drawInkedWord(context, word.text, paint.color, textColor, x, baseline);
      else {
        context.fillStyle = !paint ? textColor : brightnessOf(paint.color) > 0.5 ? '#111111' : '#ffffff';
        context.fillText(word.text, x, baseline);
      }
    }
    baseline += lineAdvance(line, fontSize);
  }

  if (style.ref) {
    setShadow(true);
    context.font = fontOf(style, 40, 500);
    context.fillStyle = textColor;
    context.globalAlpha = 0.78;
    const x =
      style.align === 'center' ? (PICTURE_WIDTH - context.measureText(reference).width) / 2 : SIDE_MARGIN;
    context.fillText(reference, x, height - margin);
    context.globalAlpha = 1;
  }
  setShadow(false);
  return boxes;
}
