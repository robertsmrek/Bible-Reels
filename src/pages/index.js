/**
 * All pages, and what the buttons on them do. A button names its action with a data-* attribute, whose value is the argument:
 * `<button data-goal="15">` calls actions.goal('15', button). Every button has only one such attribute.
 */
import { page } from '../lib/dom.js';
import { spring } from '../lib/motion.js';
import { goToBookmark, jumpTo, readCollection, readRandomStory } from '../reader/navigation.js';
import { session } from '../reader/session.js';
import { openNoteEditor } from '../sheets/note-editor.js';
import { state } from '../state/state.js';
import { save } from '../state/sync.js';
import { storyAt, topicAt } from '../text/collections.js';
import { aboutPage } from './about.js';
import { backupActions, backupPage, initBackup } from './backup.js';
import { bookPage, openChapter } from './book.js';
import { groupPage } from './discover.js';
import { libraryPage, showLibraryTab } from './library.js';
import { planActions, plansPage } from './plans.js';
import { progressPage } from './progress.js';
import { openPage, registerPages } from './router.js';
import { savedActions, savedPage } from './saved.js';
import { settingsActions, settingsPage } from './settings.js';

const actions = {
  // other pages
  library: () => openPage('library'),
  progress: () => openPage('progress'),
  settings: () => openPage('settings'),
  backup: () => openPage('backup'),
  about: () => openPage('about'),
  book: (index) => openPage('book', +index),
  group(key) {
    session.storyGroup = key;
    openPage('group');
  },

  // places in the text
  verse: (verse) => jumpTo(+verse),
  visit: (verse) => jumpTo(+verse),
  continue: (verse) => jumpTo(+verse, 'continue'),
  chapter: (index) => openChapter(+index),
  bookmark: goToBookmark,
  edit: (verse) => openNoteEditor(+verse),

  // library
  libraryTab(tab) {
    state.libraryTab = +tab;
    save();
    showLibraryTab();
  },
  topic(index) {
    session.storyGroup = '';
    readCollection(topicAt(+index));
  },
  story(index) {
    if (session.page !== 'group') session.storyGroup = '';
    readCollection(storyAt(+index));
  },
  surprise() {
    session.storyGroup = '';
    readRandomStory();
  },

  ...savedActions,
  ...planActions,
  ...settingsActions,
  ...backupActions,
};

export function initPages() {
  registerPages({
    library: libraryPage,
    book: bookPage,
    group: groupPage,
    saved: savedPage,
    progress: progressPage,
    plans: plansPage,
    settings: settingsPage,
    backup: backupPage,
    about: aboutPage,
  });

  page.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    const name = button && Object.keys(button.dataset).find((key) => key in actions);
    if (name) actions[name](button.dataset[name], button);
  });
  for (const button of document.querySelectorAll('nav button')) {
    button.onclick = () => {
      if (!button.classList.contains('on')) spring(button.querySelector('svg'), 0.8, 1.14);
      openPage(button.dataset.page);
    };
  }
  initBackup();
}
