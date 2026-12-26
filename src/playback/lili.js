/**
 * The voice Lili, computed on the phone.
 *
 * `window.VOICE_PACK` is set by start.js on the web only: {files, pronunciation, key}. The files are downloaded once
 * into their own cache. The pronunciation of every card is prepared in advance (tools/build_pronunciation.py); the
 * phone turns it into sound sentence by sentence in hlas/worker.js, a few sentences ahead.
 */
import { lastPosition, session } from '../reader/session.js';
import { state } from '../state/state.js';
import { CARDS } from '../text/library.js';

const FOLDER = 'hlas/';
const CACHE = 'hlas-1';
const BIG_FILE = 5e6;
const MODEL_TIMEOUT = 60000;
const LONG_PIECE = 150;
const PIECES_AHEAD = 5;
const MAX_SOUNDS = 24;
const PAUSE_AFTER_PIECE = 140;
const SILENCE = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';

export const lili = isSupported() ? createLili(window.VOICE_PACK) : null;

function isSupported() {
  return !!(window.VOICE_PACK && window.caches && window.Worker && window.WebAssembly);
}

// ---------- files ----------

function createStore({ files }) {
  const names = Object.keys(files);
  const urlOf = (name) => new URL(FOLDER + name, location.href).href;
  const openCache = () => caches.open(CACHE);
  const hasAll = async (wanted) => {
    const cache = await openCache();
    for (const name of wanted) if (!(await cache.match(urlOf(name)))) return false;
    return true;
  };

  async function downloadFile(cache, name, onBytes) {
    const response = await fetch(urlOf(name));
    if (!response.ok) throw Error(`sieť ${response.status}`);
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      onBytes(Math.min(received, files[name]));
    }
    const types = { wasm: 'application/wasm', js: 'text/javascript' };
    const type = types[name.split('.').pop()] || 'application/octet-stream';
    await cache.put(urlOf(name), new Response(new Blob(chunks), { headers: { 'Content-Type': type } }));
  }

  return {
    urlOf,
    size: names.reduce((sum, name) => sum + files[name], 0),
    isComplete: () => hasAll(names),
    /** Only small files are missing, e.g. a new pronunciation after a change of the text. */
    hasBigFiles: () => hasAll(names.filter((name) => files[name] > BIG_FILE)),
    async download(onProgress) {
      const cache = await openCache();
      let done = 0;
      for (const name of names) {
        if (!(await cache.match(urlOf(name)))) {
          await downloadFile(cache, name, (bytes) => onProgress(Math.min(0.99, (done + bytes) / this.size)));
        }
        done += files[name];
        onProgress(done / this.size);
      }
      const current = new Set(names.map(urlOf));
      for (const request of await cache.keys()) if (!current.has(request.url)) await cache.delete(request);
    },
    async read(name) {
      const response = await (await openCache()).match(urlOf(name));
      if (!response) throw Error(`chýba ${name}`);
      return response.arrayBuffer();
    },
  };
}

// ---------- computing ----------

/** Pronunciation of all cards and introductions: {c: string[], i: string[]}, one sentence per line. */
async function loadPronunciation(store, { pronunciation, key }) {
  const data = new Uint8Array(await store.read(pronunciation));
  const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt']);
  const zipped = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: data.slice(0, 12) },
    cryptoKey,
    data.slice(12),
  );
  const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
  const texts = JSON.parse(await new Response(stream).text());
  if (texts.c.length !== CARDS.length) throw Error('iná verzia textu');
  return texts;
}

/** Worker with the model. It computes one piece at a time; `urgent` pieces go first. */
async function startSynthesizer(store) {
  const config = JSON.parse(new TextDecoder().decode(await store.read('lili.json')));
  const model = await store.read('lili.onnx');
  const worker = new Worker(store.urlOf('worker.js'));
  const queue = [];
  let running = null;

  try {
    await new Promise((resolve, reject) => {
      setTimeout(() => reject(Error('príliš dlho')), MODEL_TIMEOUT);
      worker.onerror = (event) => reject(Error(event.message || 'worker'));
      worker.onmessage = ({ data }) => (data.ready ? resolve() : reject(Error(data.error)));
      worker.postMessage({ model, cfg: config }, [model]);
    });
  } catch (error) {
    worker.terminate();
    throw error;
  }

  const runNext = () => {
    if (running || !queue.length) return;
    running = queue.shift();
    worker.postMessage({ text: running.text, slow: running.slowness });
  };
  const finish = (settle) => {
    const job = running;
    running = null;
    if (job) settle(job);
    runNext();
  };
  worker.onmessage = ({ data }) =>
    finish((job) => {
      if (data.error) job.reject(Error(data.error));
      else job.resolve(URL.createObjectURL(new Blob([data.wav], { type: 'audio/wav' })));
    });
  worker.onerror = (event) => finish((job) => job.reject(Error(event.message || 'worker')));

  return {
    /** @returns {Promise<string>} URL of the sound */
    compute(text, slowness, urgent) {
      return new Promise((resolve, reject) => {
        const job = { text, slowness, resolve, reject };
        if (urgent) queue.unshift(job);
        else queue.push(job);
        runNext();
      });
    },
    cancelWaiting() {
      for (const job of queue.splice(0)) job.reject(Error('zrušené'));
    },
  };
}

/** Long sentences are cut at a comma, so that the first sound comes soon. */
function cutSentence(sentence) {
  const pieces = [''];
  for (const part of sentence.split(/(?<=[,;:]) /)) {
    if (pieces.at(-1) && pieces.at(-1).length + part.length > LONG_PIECE) pieces.push('');
    pieces[pieces.length - 1] += (pieces.at(-1) ? ' ' : '') + part;
  }
  return pieces;
}

function createLili(voicePack) {
  const store = createStore(voicePack);
  let isDownloaded = false;
  let isDownloading = false;
  let pronunciation = null;
  let synthesizer = null;
  let starting = null;
  let playId = 0; // raised by every play() and stop(), so that an older play() knows it is over

  /** @type {Map<string, Promise<string>>} speed and text -> URL of the sound */
  const sounds = new Map();
  const player = new Audio(); // unlike Web Audio it also plays when the phone is in silent mode
  player.preload = 'auto';
  player.setAttribute('playsinline', '');

  function start() {
    starting ||= (async () => {
      pronunciation = await loadPronunciation(store, voicePack);
      synthesizer = await startSynthesizer(store);
    })().catch((error) => {
      starting = null;
      throw error;
    });
    return starting;
  }

  function piecesOf(position) {
    const item = session.deck[position];
    let text = '';
    if (typeof item === 'number') text = pronunciation.c[item];
    else if (item?.kind === 'intro') text = pronunciation.i[item.book];
    return text ? text.split('\n').flatMap(cutSentence) : [];
  }

  function soundOf(text, slowness, urgent) {
    const key = slowness + text;
    if (!sounds.has(key)) {
      const sound = synthesizer.compute(text, slowness, urgent);
      sound.catch(() => sounds.delete(key));
      sounds.set(key, sound);
      forgetOldSounds(key);
    }
    return sounds.get(key);
  }

  function forgetOldSounds(newest) {
    while (sounds.size > MAX_SOUNDS) {
      const [key, sound] = sounds.entries().next().value;
      if (key === newest) break;
      sounds.delete(key);
      sound.then(URL.revokeObjectURL, () => {});
    }
  }

  function prepareAhead(position, nextPiece, slowness) {
    let prepared = 0;
    for (let p = position; p <= Math.min(lastPosition(), position + 2); p++) {
      for (const piece of piecesOf(p).slice(p === position ? nextPiece : 0)) {
        if (prepared++ >= PIECES_AHEAD) return;
        soundOf(piece, slowness, false).catch(() => {});
      }
    }
  }

  const playSound = (url, isCurrent) =>
    new Promise((resolve, reject) => {
      player.src = url;
      player.onended = resolve;
      player.onerror = () => reject(Error('prehrávač'));
      player.onpause = () => {
        if (!isCurrent()) resolve();
      };
      player.play().catch(reject);
    });

  const voice = {
    size: store.size,
    get isDownloaded() {
      return isDownloaded;
    },
    get isDownloading() {
      return isDownloading;
    },
    get isReady() {
      return !!synthesizer;
    },

    /** Looks what is on the phone and silently adds small missing files. */
    async init() {
      isDownloaded = await store.isComplete();
      if (!isDownloaded && (await store.hasBigFiles())) await voice.download(() => {});
    },

    async download(onProgress) {
      isDownloading = true;
      try {
        await store.download(onProgress);
        isDownloaded = true;
      } finally {
        isDownloading = false;
      }
    },

    /** Browsers allow sound only after a tap, so this must be called right in it. */
    unlock() {
      player.src = SILENCE;
      player.play().catch(() => {});
    },

    stop() {
      playId++;
      synthesizer?.cancelWaiting();
      player.pause();
    },

    /** Reads a card aloud. Resolves to false when it was stopped. */
    async play(position) {
      const id = ++playId;
      const isCurrent = () => id === playId;
      const slowness = state.playPace < 13 ? 1.28 : state.playPace > 17 ? 0.9 : 1.08;
      synthesizer?.cancelWaiting();
      await start();
      if (!isCurrent()) return false;

      const pieces = piecesOf(position);
      for (let i = 0; i < pieces.length; i++) {
        const sound = soundOf(pieces[i], slowness, true);
        prepareAhead(position, i + 1, slowness);
        const url = await sound;
        if (!isCurrent()) return false;
        await playSound(url, isCurrent);
        if (!isCurrent()) return false;
        await new Promise((resolve) => setTimeout(resolve, PAUSE_AFTER_PIECE));
        if (!isCurrent()) return false;
      }
      return true;
    },
  };
  return voice;
}
