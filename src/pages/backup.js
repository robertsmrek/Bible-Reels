/** Backup to a file or to text, and its restoring. */
import { applyAppearance } from '../lib/appearance.js';
import { $, page } from '../lib/dom.js';
import { isoDay } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { resumeReading } from '../reader/navigation.js';
import { mergeStored, serialize } from '../state/serialize.js';
import { save, storageStatus } from '../state/sync.js';
import { subpageTitle } from './parts.js';
import { openPage } from './router.js';

const MAX_FILE_SIZE = 2e7;
const INVALID = 'Toto nie je platná záloha';

export const backupPage = {
  tab: 'progress',
  parent: 'settings',
  html: () => `${subpageTitle('Záloha', 'settings')}
    <p class="empty">Postup je ${storageStatus}. V zálohe je všetko: čo si prečítal, srdiečka, poznámky, záložka aj nastavenia.</p>
    <button class="go main" data-save-file>Uložiť zálohu do súboru</button><button class="go" data-load-file>Obnoviť zo súboru</button><input id="bf" type="file" hidden aria-label="Súbor zálohy">
    <p class="empty hint">Obnova neuberie nič z toho, čo už máš prečítané. Miesto čítania a nastavenia prevezme zo zálohy.</p>
    <h4>Bez súboru</h4><textarea id="bk" aria-label="Text zálohy" placeholder="Sem vlož text zálohy"></textarea>
    <div class="seg act"><button data-copy-backup>Kopírovať zálohu</button><button data-restore-text>Obnoviť z textu</button></div>`,
};

/** Inside Claude files are saved by its own dialog; loaded in advance, because saving must start in the tap. */
let claudeDownloads = null;
async function connectClaudeDownloads() {
  try {
    claudeDownloads = (await window.claude?.use('downloads')) || null;
  } catch {
    claudeDownloads = null;
  }
}

function canShareFile(file) {
  try {
    return navigator.maxTouchPoints > 0 && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

function downloadFile(file) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

/** Claude's own dialog, the share sheet of a phone ("Save to Files"), or a normal download. */
async function saveFile() {
  const name = `biblia-zaloha-${isoDay()}.json`;
  const text = serialize();
  try {
    if (claudeDownloads) {
      await claudeDownloads.save({ filename: name, data: text });
      return toast('Záloha je uložená');
    }
    const file = new File([text], name, { type: 'application/json' });
    if (canShareFile(file)) {
      try {
        await navigator.share({ files: [file] });
        return toast('Záloha je hotová');
      } catch (error) {
        if (error.name === 'AbortError') return; // closed by the user
      }
    }
    downloadFile(file);
    toast('Záloha sa ukladá do stiahnutých súborov');
  } catch {
    toast('Súbor sa neuložil, skús kopírovať text');
  }
}

function parseBackup(text) {
  try {
    const stored = JSON.parse(String(text).replace(/^\uFEFF/, ''));
    return typeof stored?.read === 'string' ? stored : null;
  } catch {
    return null;
  }
}

function restore(text) {
  const stored = parseBackup(text);
  if (!stored) return toast(INVALID);
  stored.ts = Date.now() + 1; // the user asked for it, so it wins over the current progress
  mergeStored(stored);
  save(true);
  applyAppearance();
  openPage('home');
  resumeReading();
  toast('Postup je obnovený');
}

function onFileChosen(event) {
  if (event.target.id !== 'bf') return;
  const [file] = event.target.files;
  event.target.value = ''; // the same file can be chosen again
  if (!file) return;
  if (file.size > MAX_FILE_SIZE) return toast(INVALID);
  file.text().then(restore, () => toast('Súbor sa nedá prečítať'));
}

export function initBackup() {
  connectClaudeDownloads();
  page.addEventListener('change', onFileChosen);
}

export const backupActions = {
  saveFile,
  loadFile: () => $('#bf').click(),
  copyBackup() {
    const field = $('#bk');
    field.value = serialize();
    field.select();
    navigator.clipboard?.writeText(field.value).then(
      () => toast('Záloha je skopírovaná'),
      () => toast('Text zálohy si skopíruj ručne'),
    );
  },
  restoreText: () => restore($('#bk').value),
};
