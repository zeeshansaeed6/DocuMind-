import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatInsights } from '../src/utils/formatInsights.js';

test('formats sections as numbered lists and skips empty ones', () => {
  const text = formatInsights({ summary: 'A sync.', keyPoints: ['Launch moves'], roles: [], actionItems: ['Dev: fix', 'Sam: test'], deadlines: [] });
  assert.equal(text, 'Summary: A sync.\n\nKey points:\n1. Launch moves\n\nAction items:\n1. Dev: fix\n2. Sam: test');
});

test('falls back to a message when there is nothing', () => {
  assert.match(formatInsights({ summary: '', keyPoints: [] }), /couldn't find/);
  assert.match(formatInsights(undefined), /couldn't find/);
});
