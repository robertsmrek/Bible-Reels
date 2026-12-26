import { escapeHtml, formatNumber, plural } from '../lib/format.js';
import { ICONS } from '../lib/icons.js';
import { VERSES, verseReference } from '../text/library.js';
import { MAX_RESULTS, findCollections, findReference, searchVerses } from '../text/search.js';

const verseHtml = (verse, text) =>
  `<button class="hit" data-verse="${verse}"><b>${escapeHtml(verseReference(verse))}</b><span>${text}</span></button>`;

function collectionsHtml(collections) {
  if (!collections.length) return '';
  const rows = collections.map(
    ({ kind, index, name, label }) =>
      `<button data-${kind}="${index}"><span>${name}</span><em>${label}</em>${ICONS.chevron}</button>`,
  );
  return `<div class="list block">${rows.join('')}</div>`;
}

export function searchResultsHtml(query) {
  const reference = findReference(query);
  if (reference?.missingChapterOf) {
    const { name, chapters } = reference.missingChapterOf;
    return `<p class="empty message">${escapeHtml(name)} má len ${chapters.length} ${plural(chapters.length, 'kapitolu', 'kapitoly', 'kapitol')}.</p>`;
  }

  const found = reference ? verseHtml(reference.verse, escapeHtml(VERSES[reference.verse].text)) : '';
  const collections = collectionsHtml(findCollections(query));
  const { total, results } = searchVerses(query);
  if (!total) {
    const nothing = '<p class="empty message">Nič som nenašiel. Skús kratšie slovo alebo jeho začiatok.</p>';
    return found + collections || nothing;
  }
  const limit = total > MAX_RESULTS ? `, prvých ${MAX_RESULTS}` : '';
  const verses = results.map(({ verse, before, match, after }) =>
    verseHtml(verse, `${escapeHtml(before)}<mark>${escapeHtml(match)}</mark>${escapeHtml(after)}`),
  );
  return `${found}${collections}<h4>${formatNumber(total)} ${plural(total, 'verš', 'verše', 'veršov')}${limit}</h4>${verses.join('')}`;
}
