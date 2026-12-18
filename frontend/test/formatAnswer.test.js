import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAnswerBlocks, splitInlineBold } from '../src/utils/formatAnswer.js';

test('parseAnswerBlocks splits paragraphs, unordered lists, and ordered lists', () => {
  const input = [
    'Overview of the meeting.',
    'Second line in paragraph.',
    '',
    '- Action item one',
    '* Action item two',
    '',
    '1. First step',
    '2) Second step',
  ].join('\n');

  assert.deepEqual(parseAnswerBlocks(input), [
    { type: 'paragraph', lines: ['Overview of the meeting.', 'Second line in paragraph.'] },
    { type: 'ul', items: ['Action item one', 'Action item two'] },
    { type: 'ol', items: ['First step', 'Second step'] },
  ]);
});

test('splitInlineBold extracts bold segments safely', () => {
  assert.deepEqual(splitInlineBold('Key **skill** is **React**.'), [
    { text: 'Key ', bold: false },
    { text: 'skill', bold: true },
    { text: ' is ', bold: false },
    { text: 'React', bold: true },
    { text: '.', bold: false },
  ]);
});

import { splitQuestionAnswer } from '../src/utils/formatAnswer.js';

test('splitQuestionAnswer separates a quiz line into question and answer', () => {
  assert.deepEqual(splitQuestionAnswer('Question 1: What pigment is in leaves? Answer: Chlorophyll.'), {
    question: 'Question 1: What pigment is in leaves?',
    answer: 'Chlorophyll.',
  });
  assert.deepEqual(splitQuestionAnswer('Question 2: Where? उत्तर: यहाँ'), { question: 'Question 2: Where?', answer: 'यहाँ' });
});

test('splitQuestionAnswer ignores lines that are not quiz lines', () => {
  assert.equal(splitQuestionAnswer('Photosynthesis makes food.'), null);
  assert.equal(splitQuestionAnswer('Answer: only an answer'), null);
  assert.equal(splitQuestionAnswer(42), null);
});

import { clipForServer } from '../src/hooks/useSpeechSynthesis.js';

test('clipForServer keeps short text and cuts long text at a sentence end', () => {
  assert.equal(clipForServer('Short.'), 'Short.');
  const long = 'First sentence here. '.repeat(200);
  const out = clipForServer(long, 100);
  assert.ok(out.length <= 100);
  assert.ok(out.endsWith('.'));
});
