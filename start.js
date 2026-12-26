/**
 * Unlocks the text on this device once, then starts the app.
 *
 * data.enc = 16 bytes of salt, 12 bytes of IV, AES-GCM of the gzipped script that sets window.BIBLE. The key derived
 * from the password is kept in localStorage, so the password is asked only once. The same key opens the pronunciation
 * for the voice. Encryption is done by tools/encrypt.py.
 */
'use strict';

(async () => {
  const KEY_STORAGE = 'biblia-kluc';
  const PBKDF2_ITERATIONS = 600000;
  /** A new version found so soon after opening is used at once; later it would interrupt reading. */
  const RELOAD_WITHIN = 8000;

  const root = document.documentElement;
  const isBooting = () => root.classList.contains('boot');

  /** Shows a message instead of the app that did not start. */
  function showProblem(title, detail = '') {
    root.classList.remove('boot');
    document.querySelector('#rail').hidden = true;
    document.querySelector('#where').textContent = title;
    document.querySelector('#ref').textContent = detail;
  }

  let isReloading = false;
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const hadVersion = !!navigator.serviceWorker.controller;
    const openedAt = Date.now();
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadVersion || (Date.now() - openedAt >= RELOAD_WITHIN && !isBooting())) return;
      isReloading = true; // files of two versions must never mix
      location.reload();
    });
    navigator.serviceWorker
      .register('sw.js', { updateViaCache: 'none' })
      .then((registration) => registration.update())
      .catch(() => {});
  }

  // ---------- encryption ----------

  const toBase64 = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
  const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

  function splitEncrypted(data) {
    return { salt: data.slice(0, 16), iv: data.slice(16, 28), content: data.slice(28) };
  }

  async function deriveKey(password, salt) {
    const material = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits'],
    );
    const parameters = { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS };
    return new Uint8Array(await crypto.subtle.deriveBits(parameters, material, 256));
  }

  /** Throws when the key is wrong. */
  async function decrypt({ iv, content }, key) {
    const cryptoKey = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['decrypt']);
    const zipped = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, cryptoKey, content);
    const stream = new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).text();
  }

  // ---------- unlocking ----------

  async function unlockWithStoredKey(encrypted) {
    try {
      const key = fromBase64(localStorage.getItem(KEY_STORAGE));
      return { key, script: await decrypt(encrypted, key) };
    } catch {
      return null; // first visit, blocked storage or a changed password
    }
  }

  function storeKey(key) {
    try {
      localStorage.setItem(KEY_STORAGE, toBase64(key));
    } catch {
      // the password will be asked again next time
    }
  }

  function askForPassword(encrypted) {
    const form = document.createElement('form');
    form.id = 'lock';
    form.innerHTML = `<h2>Biblia</h2>
      <p>Zadaj heslo. Na tomto zariadení ho už potom nebudeš potrebovať.</p>
      <input type="password" autocomplete="current-password" aria-label="Heslo"><button>Otvoriť</button>`;
    document.body.append(form);
    const button = form.querySelector('button');

    return new Promise((resolve) => {
      form.onsubmit = async (event) => {
        event.preventDefault();
        button.disabled = true;
        button.textContent = 'Otváram';
        try {
          const key = await deriveKey(form.querySelector('input').value.trim(), encrypted.salt);
          const script = await decrypt(encrypted, key);
          storeKey(key);
          form.remove();
          resolve({ key, script });
        } catch {
          form.querySelector('p').textContent = 'Heslo nesedí. Skús ho zadať znova.';
          button.disabled = false;
          button.textContent = 'Otvoriť';
        }
      };
    });
  }

  // ---------- start ----------

  async function load(path) {
    const response = await fetch(path);
    if (!response.ok) throw Error(`${path}: ${response.status}`);
    return response;
  }

  function runScript(text) {
    const script = document.createElement('script');
    script.text = text;
    document.body.append(script);
  }

  registerServiceWorker();
  navigator.storage?.persist?.().catch(() => {});

  let encrypted;
  let voicePack;
  try {
    encrypted = splitEncrypted(new Uint8Array(await (await load('data.enc')).arrayBuffer()));
    voicePack = await (await load('hlas/pack.json')).json();
  } catch {
    return showProblem('Text sa nenačítal, skontroluj pripojenie');
  }
  const { key, script } = (await unlockWithStoredKey(encrypted)) || (await askForPassword(encrypted));
  if (isReloading) return;

  runScript(script); // sets window.BIBLE and window.GONE
  window.VOICE_PACK = { ...voicePack, key };
  try {
    await import('./src/main.js');
  } catch (error) {
    if (!isReloading) showProblem('Appka sa nespustila', String(error.message || error).slice(0, 90));
  }
})();
