/** Imported first by tests of modules that need the text: a tiny Bible instead of the real one. */
const verses = (count, text = 'Krátky verš.') =>
  Array.from({ length: count }, (_, i) => [String(i + 1), text]);

const LONG = Array.from({ length: 12 }, () => 'Toto je veta jedného veľmi dlhého verša v tejto knihe.').join(
  ' ',
);

export const SOURCE = [
  [
    'Genezis',
    'Gn',
    0,
    [
      verses(5),
      [
        ['1', LONG, 'Nadpis'],
        ['3', 'Číslo dva chýba.'],
      ],
    ],
    '00',
  ],
  ['Žalmy', 'Ž', 0, [verses(2, 'Prvý riadok\ndruhý riadok'), verses(3)], '00'],
  ['Príslovia', 'Prís', 0, [verses(3)], '0'],
  ['Matúš', 'Mt', 1, [verses(4), verses(4)], '00'],
  ['Marek', 'Mk', 1, [verses(3)], '0'],
  ['Lukáš', 'Lk', 1, [verses(3)], '0'],
  ['Ján', 'Jn', 1, [verses(3, 'Lebo Boh tak miloval svet.')], '0'],
  ['Enoch', 'En', 2, [verses(2)], '0'],
];
globalThis.window = { BIBLE: SOURCE, GONE: [2], ADDED: [3, 10] };
