/**
 * Saving. Progress is always kept in localStorage. When the app runs as an artifact inside Claude, `window.claude`
 * exists and progress is also kept in the user's account; on the web that part does nothing.
 */
import { mergeStored, serialize } from './serialize.js';
import { state } from './state.js';

const STORAGE_KEY = 'biblia-v1';
const SAVE_DELAY = 5000;
const RETRY_DELAY = 15000;
const PULL_INTERVAL = 30000;

let hasChanges = false;
let timer = 0;
let account = null; // document in the database of the artifact
let isPushing = false;
let lastPull = 0;
let onAccountChange = () => {};

/** Where the progress is, as shown to the user: "Postup je …". */
export let storageStatus = 'len v tomto zariadení';

export function loadProgress() {
  try {
    mergeStored(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    // storage is blocked or damaged: start from the beginning
  }
}

function saveLocally() {
  try {
    localStorage.setItem(STORAGE_KEY, serialize());
  } catch {
    // storage is blocked or full; reading must go on
  }
}

/** Call after every change of the state. Writes are grouped, unless `immediately` is set. */
export function save(immediately = false) {
  state.savedAt = Date.now();
  hasChanges = true;
  if (immediately) writeNow();
  else schedule(writeNow, SAVE_DELAY);
}

/** For values that change every second: they are written with the next save or when the app is left. */
export const markChanged = () => (hasChanges = true);
export const saveIfChanged = () => hasChanges && save(true);

function schedule(action, delay) {
  timer ||= setTimeout(() => {
    timer = 0;
    action();
  }, delay);
}

function writeNow() {
  saveLocally();
  pushToAccount();
}

async function pushToAccount() {
  if (!account || !hasChanges || isPushing) return;
  isPushing = true;
  hasChanges = false;
  try {
    await account.set({ json: serialize() });
    storageStatus = 'uložený v tvojom účte';
  } catch {
    hasChanges = true;
    storageStatus = 'zápis do účtu zlyhal, skúsim znova';
  }
  isPushing = false;
  if (hasChanges) schedule(pushToAccount, RETRY_DELAY);
}

/** Returns false when the account could not be read, so that it is not overwritten. */
async function pullFromAccount() {
  const snapshot = await account.get();
  if (!snapshot.exists) return !snapshot.metadata?.fromCache;
  const previousVerse = state.verse;
  const isNewer = mergeStored(JSON.parse(snapshot.data().json));
  lastPull = Date.now();
  onAccountChange({ isNewer, hasMoved: state.verse !== previousVerse });
  return true;
}

/** Takes over progress made meanwhile on another device. */
export function refreshFromAccount() {
  if (account && Date.now() - lastPull > PULL_INTERVAL) pullFromAccount().catch(() => {});
}

export async function connectAccount(onChange) {
  if (!window.claude) return;
  onAccountChange = onChange;
  try {
    const [database, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!database || !user) return;
    account = database.doc(`data/users/${await user.id()}/state/progress`);
    if (!(await pullFromAccount())) {
      account = null;
      return;
    }
    storageStatus = 'uložený v tvojom účte';
    if (state.savedAt) pushToAccount();
  } catch {
    account = null;
  }
}
