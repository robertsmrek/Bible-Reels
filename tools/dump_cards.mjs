/** Prints the texts that the voice reads as JSON: {c: text of every card, i: name and introduction of every book}. */
import fs from 'node:fs';

globalThis.window = {};
const script = fs.readFileSync(new URL('../private/data.js', import.meta.url), 'utf8');
new Function('window', script)(globalThis.window);

const { BOOKS, CARDS } = await import('../src/text/library.js');
const { INTROS } = await import('../src/content/intros.js');
const texts = {
  c: CARDS.map((card) => card.parts.map((part) => part.text).join('\n')),
  i: BOOKS.map((book) => `${book.name}. ${INTROS[book.index].about}`),
};
process.stdout.write(JSON.stringify(texts));
