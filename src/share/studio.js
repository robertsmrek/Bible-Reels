/** Sharing: a small editor of a picture with verses. */
import { SCENE_COUNT } from '../art/scenes.js';
import { sheet } from '../lib/dom.js';
import { escapeHtml, oneLine, plural } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { toast } from '../lib/toast.js';
import { stopPlaying } from '../playback/player.js';
import { chapterPicture } from '../reader/pictures.js';
import { session } from '../reader/session.js';
import { closeSheet } from '../sheets/sheet.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { BOOKS, CARDS, VERSES, textLength } from '../text/library.js';
import { PICTURE_WIDTH, createBackground, drawPicture } from './drawing.js';
import {
  ALIGNMENTS,
  BACKGROUNDS,
  COLOR_NAMES,
  FONTS,
  PEN_COLORS,
  RANGES,
  RATIOS,
  TEXT_COLORS,
  normalizeStyle,
} from './options.js';

const MAX_TEXT_LENGTH = 1200;
/** The file is prepared in advance, because sharing must start right in the tap. */
const PREPARE_FILE_AFTER = 160;

const TABS = { verses: 'Verše', background: 'Pozadie', text: 'Text', colors: 'Farby' };

// ---------- HTML of the controls ----------
// data-set="key" data-value="value" changes the style or the pen, data-act="name" runs an action

const choice = (key, value, label, isOn, attributes = '') =>
  `<button data-set="${key}" data-value="${value}" class="${isOn ? 'on' : ''}" aria-pressed="${isOn}" ${attributes}>${label}</button>`;

const swatch = (key, value, isOn, label) => {
  const special = { none: 'clear', art: 'pic', auto: 'auto' }[value] || '';
  const color = value.startsWith('#') ? `background:${value}` : '';
  return `<button data-set="${key}" data-value="${value}" class="swatch ${isOn ? 'on' : ''} ${special}" style="${color}" aria-label="${label}" aria-pressed="${isOn}">${value === 'auto' ? 'A' : ''}</button>`;
};

const optionRow = (label, buttons) =>
  `<div class="option-row"><span>${label}</span><div class="options">${buttons}</div></div>`;

const slider = (key, label, name, value) =>
  `<div class="option-row"><span>${label}</span><input type="range" data-range="${key}" min="${RANGES[key].min}" max="${RANGES[key].max}" value="${value}" aria-label="${name}"></div>`;

const showOrHide = (key, isShown) =>
  choice(key, 'true', 'Zobraziť', isShown) + choice(key, 'false', 'Skryť', !isShown);

function studioHtml() {
  const tabs = Object.entries(TABS).map(([tab, label]) => `<button data-tab="${tab}">${label}</button>`);
  return `<div role="dialog" aria-label="Zdieľať" class="studio-in">
    <div class="studio-bar"><button class="icon" data-a="x" aria-label="Zavrieť">${ICONS.close}</button>
      <button class="btn" data-act="copy">Kopírovať text</button><button class="btn main" data-act="send">Zdieľať</button></div>
    <div class="view"><canvas aria-label="Náhľad obrázka" role="img"></canvas></div>
    <div class="seg tabs">${tabs.join('')}</div><div class="controls"></div>
    <div class="verse-picker"></div><button class="go main" data-act="picked">Hotovo</button></div>`;
}

// ---------- the studio ----------

export function openStudio() {
  stopPlaying();
  const card = CARDS[session.card];
  const book = BOOKS[card.book];
  const style = normalizeStyle(state.shareStyle);
  const originalPicture = chapterPicture(card.book, card.chapter);
  const background = createBackground();

  /** @type {import('./drawing.js').SharedVerse[]} */
  let verses = card.parts.map(({ verse, text }) => ({ verse, text, number: VERSES[verse].number }));
  let picture = originalPicture;
  /** @type {Map<string, import('./drawing.js').WordPaint>} */
  const paints = new Map();
  let pen = { color: PEN_COLORS[0], kind: 'ink' };
  let tab = 'verses';
  let isPicking = false;
  let wordBoxes = [];
  let file = null;
  let fileTimer = 0;

  sheet.className = 'studio';
  sheet.innerHTML = studioHtml();
  sheet.hidden = false;
  const canvas = sheet.querySelector('canvas');
  const picker = sheet.querySelector('.verse-picker');

  const firstVerse = () => verses[0].verse;
  const lastVerse = () => verses.at(-1).verse;

  function reference() {
    const first = VERSES[firstVerse()];
    const last = VERSES[lastVerse()];
    const start = `${book.name} ${first.chapter + 1},${first.number}`;
    if (first.chapter !== last.chapter) return `${start} – ${last.chapter + 1},${last.number}`;
    return lastVerse() > firstVerse() ? `${start}–${last.number}` : start;
  }

  // ---------- picture ----------

  const createFile = () =>
    new Promise((resolve) => {
      canvas.toBlob(
        (blob) => resolve(blob && new File([blob], 'vers.png', { type: 'image/png' })),
        'image/png',
      );
    });

  function draw() {
    wordBoxes = drawPicture(canvas, { verses, reference: reference(), style, picture, paints, background });
    file = null;
    clearTimeout(fileTimer);
    fileTimer = setTimeout(async () => (file = await createFile()), PREPARE_FILE_AFTER);
  }

  function rememberStyle() {
    state.shareStyle = { ...style };
    save();
  }

  // ---------- controls ----------

  const controls = {
    verses() {
      const more = lastVerse() + 1 < book.endVerse ? '<button data-act="more">+ ďalší verš</button>' : '';
      return (
        optionRow('Verše', `<button data-act="pick" class="on">Vybrať verše</button>${more}`) +
        optionRow('Miesto', showOrHide('ref', style.ref)) +
        optionRow('Čísla veršov', showOrHide('nums', style.nums))
      );
    },
    background() {
      const colors = BACKGROUNDS.map((bg) => swatch('bg', bg, style.bg === bg, COLOR_NAMES[bg]));
      const hint =
        style.bg === 'none'
          ? 'Obrázok bude priehľadný. Hodí sa do Stories alebo na vlastnú fotku.'
          : 'Text sa farbou prispôsobí pozadiu.';
      const pictureControls =
        slider('dim', 'Jas obrazu', 'Jas obrazu', style.dim) +
        optionRow(
          'Obraz',
          '<button data-act="other">Iný obraz</button><button data-act="original">Pôvodný</button>',
        );
      return (
        optionRow('Pozadie', colors.join('')) +
        (style.bg === 'art' ? pictureControls : `<p class="empty">${hint}</p>`)
      );
    },
    text() {
      const ratios = Object.entries(RATIOS).map(([key, { label }]) =>
        choice('ratio', key, label, style.ratio === key),
      );
      const fonts = Object.entries(FONTS).map(([key, { label, family }]) =>
        choice('font', key, label, style.font === key, `style="font-family:${family.replace(/"/g, "'")}"`),
      );
      const alignments = Object.entries(ALIGNMENTS).map(([key, label]) =>
        choice('align', key, label, style.align === key),
      );
      return (
        optionRow('Formát', ratios.join('')) +
        optionRow('Písmo', fonts.join('')) +
        optionRow('Zarovnať', alignments.join('')) +
        slider('size', 'Veľkosť', 'Veľkosť textu', style.size)
      );
    },
    colors() {
      const pens = PEN_COLORS.map((color) => swatch('pen', color, pen.color === color, 'Farba slov'));
      const kinds =
        choice('kind', 'ink', 'Písmo', pen.kind === 'ink') +
        choice('kind', 'mark', 'Zvýrazniť', pen.kind === 'mark') +
        (paints.size ? '<button data-act="wipe">Zmazať</button>' : '');
      const inks = TEXT_COLORS.map((ink) =>
        swatch('ink', ink, style.ink === ink, COLOR_NAMES[ink] || 'Farba textu'),
      );
      return (
        '<p class="empty">Ťukni na slová v náhľade alebo cez ne prejdi prstom.</p>' +
        optionRow('Farba slov', pens.join('')) +
        optionRow('Štýl', kinds) +
        optionRow('Celý text', inks.join(''))
      );
    },
  };

  function showControls() {
    const box = sheet.querySelector('.controls');
    const { scrollTop } = box;
    box.innerHTML = controls[tab]();
    box.scrollTop = scrollTop;
    for (const button of sheet.querySelectorAll('.tabs button')) {
      const isOn = button.dataset.tab === tab;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn);
    }
  }

  function drawWithControls() {
    draw();
    showControls();
  }

  function changeOption(key, value) {
    if (key === 'pen') pen = { ...pen, color: value };
    else if (key === 'kind') pen = { ...pen, kind: value };
    else {
      style[key] = { true: true, false: false }[value] ?? value;
      rememberStyle();
    }
    drawWithControls();
  }

  // ---------- selection of verses, also across cards and chapters ----------

  function select(first, last) {
    if (textLength(first, last) > MAX_TEXT_LENGTH) {
      toast('Viac textu sa na obrázok nezmestí');
      return false;
    }
    verses = [];
    for (let verse = first; verse <= last; verse++) {
      verses.push({ verse, text: VERSES[verse].text, number: VERSES[verse].number });
    }
    return true;
  }

  function openPicker() {
    isPicking = true;
    const from = VERSES[firstVerse()].chapter;
    const to = Math.min(book.chapters.length - 1, Math.max(VERSES[lastVerse()].chapter, card.chapter) + 1);
    let html = '';
    for (let chapter = from; chapter <= to; chapter++) {
      const { firstVerse: first, endVerse } = book.chapters[chapter];
      html += `<h4>${escapeHtml(book.name)} ${chapter + 1}</h4>`;
      for (let verse = first; verse < endVerse; verse++) {
        const { number, text } = VERSES[verse];
        html += `<button data-pick="${verse}"><sup>${escapeHtml(number)}</sup>${escapeHtml(oneLine(text))}</button>`;
      }
    }
    picker.innerHTML = html;
    sheet.querySelector('.studio-in').classList.add('picking');
    showSelection();
    picker.querySelector('.on')?.scrollIntoView({ block: 'center' });
  }

  function showSelection() {
    for (const button of picker.querySelectorAll('[data-pick]')) {
      const verse = +button.dataset.pick;
      const isOn = verse >= firstVerse() && verse <= lastVerse();
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn);
    }
    const count = lastVerse() - firstVerse() + 1;
    sheet.querySelector('[data-act=picked]').textContent =
      `Hotovo, ${count} ${plural(count, 'verš', 'verše', 'veršov')}`;
  }

  /** Outside the selection a tap stretches it, on its edge it shortens it, inside it starts again from there. */
  function pickVerse(verse) {
    const first = firstVerse();
    const last = lastVerse();
    if (first === last && verse === first) return;
    if (verse < first) select(verse, last);
    else if (verse > last) select(first, verse);
    else if (verse === first) select(first + 1, last);
    else if (verse === last) select(first, last - 1);
    else select(verse, verse);
    showSelection();
  }

  function closePicker() {
    isPicking = false;
    sheet.querySelector('.studio-in').classList.remove('picking');
    picker.innerHTML = '';
    drawWithControls();
  }

  // ---------- painting words with a tap or by sliding over them ----------

  function initPainting() {
    let brush = ''; // the first word decides whether the whole stroke adds or removes colour

    const wordAt = ({ clientX, clientY }) => {
      const area = canvas.getBoundingClientRect();
      const x = ((clientX - area.left) * PICTURE_WIDTH) / area.width;
      const y = ((clientY - area.top) * canvas.height) / area.height;
      return wordBoxes.find(
        (box) => x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height,
      );
    };
    const paintWord = (event) => {
      const word = wordAt(event);
      if (!word) return;
      const paint = paints.get(word.key);
      const isSame = paint?.color === pen.color && paint?.kind === pen.kind;
      brush ||= isSame ? 'remove' : 'add';
      if (brush === 'add' && !isSame) paints.set(word.key, { ...pen });
      else if (brush === 'remove' && paint) paints.delete(word.key);
      else return;
      draw();
    };

    canvas.onpointerdown = (event) => {
      event.preventDefault();
      canvas.setPointerCapture?.(event.pointerId);
      brush = '';
      if (tab !== 'colors') {
        tab = 'colors';
        showControls();
      }
      paintWord(event);
      canvas.onpointermove = paintWord;
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      canvas.onpointermove = null;
      if (tab === 'colors') showControls();
    };
  }

  // ---------- actions ----------

  async function send() {
    const picture = file || (await createFile());
    let canShare = false;
    try {
      canShare = !!navigator.canShare?.({ files: [picture] });
    } catch {
      // not supported
    }
    if (canShare) {
      try {
        await navigator.share({ files: [picture] });
        return;
      } catch (error) {
        if (error.name === 'AbortError') return; // closed by the user
      }
    }
    showFinishedPicture();
  }

  /** Without system sharing: the finished picture can be saved by holding a finger on it. */
  function showFinishedPicture() {
    const image = new Image();
    image.alt = 'Hotový obrázok';
    image.src = canvas.toDataURL('image/png');
    sheet.querySelector('.view').replaceChildren(image);
    sheet.querySelector('.tabs').hidden = true;
    sheet.querySelector('[data-act=send]').hidden = true;
    sheet.querySelector('.controls').innerHTML =
      '<p class="empty">Podrž prst na obrázku a ulož ho.</p><button class="go" data-act="edit">Späť k úpravám</button>';
  }

  const actions = {
    send,
    pick: openPicker,
    picked: closePicker,
    edit() {
      sheet.querySelector('.view').replaceChildren(canvas);
      sheet.querySelector('.tabs').hidden = false;
      sheet.querySelector('[data-act=send]').hidden = false;
      drawWithControls();
    },
    more() {
      if (select(firstVerse(), lastVerse() + 1)) drawWithControls();
    },
    other() {
      let { motif } = picture;
      while (motif === picture.motif) motif = Math.floor(Math.random() * SCENE_COUNT);
      picture = { motif, seed: Math.floor(Math.random() * 1e9) };
      draw();
    },
    original() {
      picture = originalPicture;
      draw();
    },
    wipe() {
      paints.clear();
      drawWithControls();
    },
    async copy() {
      const text = verses.map((verse) => oneLine(verse.text)).join(' ');
      try {
        await navigator.clipboard.writeText(`${text}\n${reference()}`);
        toast('Text je skopírovaný');
      } catch {
        toast('Kopírovanie tu nie je povolené');
      }
    },
  };

  function close() {
    clearTimeout(fileTimer);
    background.release();
    canvas.width = 0;
    closeSheet();
  }

  sheet.oninput = (event) => {
    const key = event.target.dataset.range;
    if (!key) return;
    style[key] = +event.target.value;
    draw();
    rememberStyle();
  };
  sheet.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { pick, a: closing, act, tab: nextTab, set, value } = button.dataset;
    if (pick) pickVerse(+pick);
    else if (closing) {
      if (isPicking) closePicker();
      else close();
    } else if (act) actions[act]();
    else if (nextTab) {
      tab = nextTab;
      showControls();
    } else if (set) changeOption(set, value);
  };

  initPainting();
  drawWithControls();
}
