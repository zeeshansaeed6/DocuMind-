const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { exactCountNote } = require('../services/countMentions');

const chat = fs.readFileSync(__dirname + '/fixtures/chat.txt', 'utf8');

test('counts a name exactly in the chat fixture', () => {
  const note = exactCountNote('How many times was Zeeshan mentioned?', chat);
  assert.match(note, /"zeeshan": 3 occurrences in total, of which 0 are sender labels.*so 3 mentions/);
});

test('separates sender labels from mentions', () => {
  const note = exactCountNote('How many times was Rahul mentioned?', chat);
  assert.match(note, /"rahul": 3 occurrences in total, of which 2 are sender labels.*so 1 mentions/);
});

test('matches whole words only, case-insensitively', () => {
  const note = exactCountNote('how many times was ann mentioned', 'Ann hi. Joanne ran. ANN: ok. annex');
  assert.match(note, /"ann": 2 occurrences/);
});

test('handles full names and special characters safely', () => {
  const note = exactCountNote('How many times was Dev Rao mentioned?', 'Dev Rao spoke. Dev left. Rao stayed.');
  assert.match(note, /"dev rao": 1 occurrences/);
  assert.match(note, /"dev": 2 occurrences/);
  assert.doesNotThrow(() => exactCountNote('How many times was a+b(c mentioned', 'x'));
});

test('ignores questions that are not counting questions', () => {
  assert.strictEqual(exactCountNote('Summarize this', chat), '');
  assert.strictEqual(exactCountNote('How many times was my name mentioned?', chat), '');
});
