import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeSessions } from '../src/utils/storage.js';

const s = (id, updatedAt, extra = {}) => ({ id, updatedAt, fileName: id + '.pdf', messages: [], ...extra });

test('mergeSessions keeps one session per id, the newer one, newest first', () => {
  const merged = mergeSessions(
    [s('a', '2026-01-02', { messages: ['local'] }), s('b', '2026-01-05')],
    [s('a', '2026-01-03', { messages: ['remote'] }), s('c', '2026-01-04')]
  );
  assert.deepEqual(merged.map((x) => x.id), ['b', 'c', 'a']);
  assert.deepEqual(merged.find((x) => x.id === 'a').messages, ['remote']);
});

test('mergeSessions works when one side is empty and caps at 50', () => {
  assert.deepEqual(mergeSessions([], []), []);
  const many = Array.from({ length: 60 }, (_, i) => s('x' + i, String(1000 + i)));
  assert.equal(mergeSessions(many, []).length, 50);
});
