/** Menu of the red ribbon. */
import { escapeHtml } from '../lib/format.js';
import { ticLabel } from '../lib/haptics.js';
import { stopPlaying } from '../playback/player.js';
import { putBookmark, removeBookmark } from '../reader/bookmark.js';
import { goBack, goToBookmark } from '../reader/navigation.js';
import { bookmarkCard, canReturn, cardOfPlace } from '../reader/places.js';
import { session } from '../reader/session.js';
import { state } from '../state/state.js';
import { firstVerseOf, verseReference } from '../text/library.js';
import { openMenu } from './sheet.js';

const item = (action, label, verse) =>
  `<button data-a="${action}"><span>${label}</span><em>${escapeHtml(verseReference(verse))}</em></button>`;

export function openBookmarkMenu() {
  stopPlaying();
  const card = bookmarkCard();
  let html = '';
  if (card !== session.card) {
    html += item('go', 'Ísť na záložku', state.bookmark.g);
    html += `<div class="tic-wrap">${item('put', 'Presunúť záložku sem', firstVerseOf(session.card))}${ticLabel()}</div>`;
  }
  if (canReturn() && cardOfPlace(state.returnTo) !== card)
    html += item('back', 'Späť, kde si čítal', state.returnTo.g);
  html += '<button data-a="del"><span>Odstrániť záložku</span></button>';

  openMenu('Záložka', `<div class="list">${html}</div>`, {
    go: goToBookmark,
    put: putBookmark,
    back: goBack,
    del: removeBookmark,
  });
}
