import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as format from '../../src/lib/format.js';

test('percentages never lie at the edges', () => {
  assert.equal(format.formatPercent(0), '0 %');
  assert.equal(format.formatPercent(0.001), '<0,01 %');
  assert.equal(format.formatPercent(0.35), '0,35 %');
  assert.equal(format.formatPercent(12.34), '12,3 %');
  assert.equal(format.formatPercent(99.99), '99,9 %');
  assert.equal(format.formatPercent(100), '100 %');
});

test('Slovak plurals', () => {
  const days = (n) => format.plural(n, 'deň', 'dni', 'dní');
  assert.deepEqual([0, 1, 2, 4, 5, 21].map(days), ['dní', 'deň', 'dni', 'dni', 'dní', 'dní']);
});

test('search ignores diacritics and letter case', () => {
  assert.equal(format.normalize('Ľúbosť ŽIVOTA'), 'lubost zivota');
});

test('single-letter words stay with the next word', () => {
  assert.equal(format.tieShortWords('bol v a z domu'), 'bol v\u00a0a\u00a0z\u00a0domu');
});

test('HTML is escaped', () => {
  assert.equal(format.escapeHtml('<b a="1">&\''), '&#60;b a=&#34;1&#34;&#62;&#38;&#39;');
});
