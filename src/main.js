/** Starts the app. start.js imports this file after the text is decrypted into window.BIBLE. */
import { applyAppearance, initAppearance } from './lib/appearance.js';
import { initHaptics } from './lib/haptics.js';
import { initBackButton } from './pages/back-button.js';
import { initPages } from './pages/index.js';
import { openPage } from './pages/router.js';
import { lili } from './playback/lili.js';
import { stopPlaying } from './playback/player.js';
import { initActions } from './reader/actions.js';
import { initBookmark } from './reader/bookmark.js';
import { initGestures } from './reader/gestures.js';
import { updateHeader } from './reader/header.js';
import { resumeReading } from './reader/navigation.js';
import { initPager, onFeedResized } from './reader/pager.js';
import { startMovement } from './reader/pictures.js';
import { initReadingTime } from './reader/reading-time.js';
import { session } from './reader/session.js';
import { initSheet } from './sheets/sheet.js';
import { state } from './state/state.js';
import { connectAccount, loadProgress, refreshFromAccount, saveIfChanged } from './state/sync.js';
import { warmUpSearch } from './text/search.js';

/** Progress from another device has been merged. */
function onAccountChange({ isNewer, hasMoved }) {
  applyAppearance();
  const isElsewhere =
    session.mode === 'plan' ? state.planProgress[state.planId]?.day !== session.planDay : hasMoved;
  if (isNewer && session.mode !== 'collection' && isElsewhere) resumeReading();
  else updateHeader();
}

function saveWhenLeaving() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopPlaying();
      saveIfChanged();
    } else {
      startMovement();
      refreshFromAccount();
    }
  });
  addEventListener('pagehide', saveIfChanged);
}

loadProgress();
initPager(resumeReading);
initHaptics();
initGestures();
initActions();
initBookmark();
initSheet();
initPages();
initReadingTime();
saveWhenLeaving();

document.documentElement.classList.remove('boot');
session.isStarted = true;
initAppearance();
openPage('home');
resumeReading();
if (session.position < 0) setTimeout(onFeedResized, 300); // the screen had no size yet

initBackButton();
connectAccount(onAccountChange);
lili?.init().catch(() => {});
setTimeout(warmUpSearch, 2500);
