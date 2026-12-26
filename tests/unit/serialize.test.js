import './setup.js';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { mergeStored, serialize } = await import('../../src/state/serialize.js');
const { state } = await import('../../src/state/state.js');
const { isRead, readCount } = await import('../../src/state/reading.js');

// The tests share one state, as the app does; every test uses other verses and days.

test('stored progress keeps its names, because old backups must work for ever', () => {
  const names = Object.keys(JSON.parse(serialize()));
  for (const name of [
    'ver',
    'ts',
    'read',
    'v',
    'last',
    'rd',
    'bm',
    'back',
    'plan',
    'plans',
    'mk',
    'notes',
    'days',
    'fs',
    'goal',
    'bg',
  ]) {
    assert.ok(names.includes(name), name);
  }
});

test('read verses of two devices are united', () => {
  mergeStored({ ver: 2, ts: 1, read: '0-1' });
  mergeStored({ ver: 2, ts: 1, read: '1-2,5-5' });
  assert.deepEqual([0, 1, 2, 3, 5].map(isRead), [true, true, true, false, true]);
  assert.equal(readCount.all, 4);
  assert.equal(JSON.parse(serialize()).read, '0-2,5-5');
});

test('merging the own progress changes nothing', () => {
  const before = serialize();
  mergeStored(JSON.parse(before));
  assert.equal(serialize(), before);
});

test('settings follow the newer device, counters the higher value', () => {
  mergeStored({ ver: 2, ts: 100, fs: 25, scrolls: 10 });
  assert.equal(mergeStored({ ver: 2, ts: 50, fs: 18, scrolls: 7 }), false);
  assert.equal(state.fontSize, 25);
  assert.equal(state.cardsTurned, 10);
  assert.equal(mergeStored({ ver: 2, ts: 200, fs: 18 }), true);
  assert.equal(state.fontSize, 18);
});

test('a removed heart does not come back from an older device', () => {
  mergeStored({ ver: 2, ts: 1, mk: { 4: 1000 } });
  mergeStored({ ver: 2, ts: 1, mk: { 4: -2000 } });
  mergeStored({ ver: 2, ts: 1, mk: { 4: 1000 } });
  assert.equal(state.hearts[4], -2000);
});

test('positions saved by version 1 are shifted by the removed verses', () => {
  mergeStored({ ts: 1, marks: [7] });
  assert.ok(state.hearts[6] > 0);
});

test('damaged data is ignored', () => {
  const before = serialize();
  for (const bad of [null, 5, 'x', [], {}, { ver: 2, read: 'x-y,-5,99999-999999', mk: { x: 1, 99999: 5 } }])
    mergeStored(bad);
  mergeStored({
    ver: 2,
    notes: { 99999: { t: 9 } },
    plans: { nonsense: { day: 1 } },
    bm: { g: 99999, t: 9e15 },
  });
  assert.equal(serialize(), before);
  mergeStored({
    ver: 2,
    ts: state.savedAt + 1,
    theme: 'pink',
    fs: 900,
    plan: 'nonsense',
    v: -4,
    last: [null, 'a'],
  });
  assert.equal(state.theme, 'dark');
  assert.equal(state.fontSize, 18);
  assert.equal(state.planId, '');
});
