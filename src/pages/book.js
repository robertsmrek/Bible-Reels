/** Chapters of one book. */
import { escapeHtml, formatPercent } from '../lib/format.js';
import { toast } from '../lib/toast.js';
import { goToBookmark, jumpTo } from '../reader/navigation.js';
import { hasBookmark } from '../reader/places.js';
import { session } from '../reader/session.js';
import { bookPercent, chapterShare, isRead } from '../state/reading.js';
import { state } from '../state/state.js';
import { BOOKS, CARDS, cardOfVerse } from '../text/library.js';
import { drawChapterPictures, progressBar, subpageTitle } from './parts.js';

const contains = ({ firstVerse, endVerse }, verse) => verse >= firstVerse && verse < endVerse;
const hasRibbon = (chapter) => hasBookmark() && contains(chapter, state.bookmark.g);

let bookIndex = 0;

function chapterHtml(chapter, index) {
  const share = chapterShare(chapter);
  const isDone = share === 1;
  const current = CARDS[session.card];
  const isCurrent = current.book === bookIndex && current.chapter === index;
  const status = isDone ? 'done' : share ? 'some' : '';
  const label = isDone ? ', prečítaná' : share ? `, prečítané ${Math.floor(share * 100)} %` : '';
  const bar = share && !isDone ? `<i style="--p:${Math.max(8, Math.min(94, share * 100))}%"></i>` : '';
  return `<button class="${status} ${isCurrent ? 'now' : ''}" data-chapter="${index}" aria-label="${index + 1}${label}"><span>${index + 1}</span>${hasRibbon(chapter) ? '<u></u>' : ''}${bar}</button>`;
}

export const bookPage = {
  tab: 'library',
  parent: 'library',
  html(index) {
    bookIndex = index;
    const book = BOOKS[index];
    return `${subpageTitle(escapeHtml(book.name), 'library', 'Všetky knihy')}${progressBar(bookPercent(book), 'g')}
      <p class="lead">${formatPercent(bookPercent(book))} prečítané</p>
      <div class="chapters">${book.chapters.map(chapterHtml).join('')}</div>`;
  },
  onOpen: drawChapterPictures,
};

/** The first unread verse after the reading place, or the first one in the chapter. */
function firstUnreadVerse({ firstVerse, endVerse }) {
  const from = contains({ firstVerse, endVerse }, state.readingPlace) ? state.readingPlace : firstVerse;
  let verse = from;
  while (verse < endVerse && isRead(verse)) verse++;
  if (verse < endVerse) return verse;
  verse = firstVerse;
  while (isRead(verse)) verse++;
  return verse;
}

/** Opens a chapter of the shown book: at the ribbon, where reading was left, or at its beginning. */
export function openChapter(index) {
  const chapter = BOOKS[bookIndex].chapters[index];
  if (hasRibbon(chapter)) {
    toast('Otvorené na záložke');
    return goToBookmark();
  }
  const share = chapterShare(chapter);
  const isPartlyRead = share > 0 && share < 1;
  const verse = isPartlyRead ? firstUnreadVerse(chapter) : chapter.firstVerse;
  if (cardOfVerse(verse) !== cardOfVerse(chapter.firstVerse)) toast('Pokračuješ tam, kde si skončil');
  jumpTo(verse, 'chapter');
}
