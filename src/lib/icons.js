/** Inline SVG icons used by generated HTML. Icons of fixed buttons are in index.html. */

const icon = (paths, attributes = '') => `<svg ${attributes} viewBox="0 0 24 24">${paths}</svg>`;

export const ICONS = {
  back: icon('<path d="m15 5-7 7 7 7"/>'),
  close: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
  chevron: icon('<path d="m9 5 7 7-7 7"/>', 'class="chev"'),
  settings: icon(
    '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  ),
  search: icon('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
  more: icon('<path d="M5 12h.01M12 12h.01M19 12h.01"/>'),
  sort: icon('<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>'),
  check: icon('<path d="m5 12.500 4.500 4.500L19 7.500"/>', 'class="ok" aria-label="prečítané"'),
  pen: icon('<path d="M4 20l1-4L16 5l3 3L8 19z"/>', 'class="pen"'),
  heart: icon(
    '<path d="M12 20s-8.500-4.900-8.500-11A4.700 4.700 0 0 1 12 6.200 4.700 4.700 0 0 1 20.500 9c0 6.100-8.500 11-8.500 11z"/>',
    'class="heart-icon"',
  ),
  dice: icon(
    '<path d="M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c1.700 0 2.700-1.100 3.400-2.500M13.500 9.500C14.200 8 15 7 16.500 7H20M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/>',
    'class="dice"',
  ),
};
