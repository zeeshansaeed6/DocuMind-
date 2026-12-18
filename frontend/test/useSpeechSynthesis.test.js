import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chunkText,
  getSpeechSynthesis,
  getVoiceFallbackMessage,
  selectVoice,
  stripMarkdown,
} from '../src/hooks/useSpeechSynthesis.js';

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

test('getSpeechSynthesis detects speechSynthesis + SpeechSynthesisUtterance support', () => {
  delete globalThis.window;
  assert.equal(getSpeechSynthesis(), null);

  globalThis.window = { speechSynthesis: {} };
  assert.equal(getSpeechSynthesis(), null);

  const synth = { speak() {}, cancel() {} };
  globalThis.window = { speechSynthesis: synth, SpeechSynthesisUtterance: function Utterance() {} };
  assert.equal(getSpeechSynthesis(), synth);
});

test('stripMarkdown removes headings, bold, italics, code, links, and bullets cleanly', () => {
  const md = '# Summary\n\n- **Key point**: check `src/app.js` and [the docs](https://example.com).\n*Note*: done.';
  assert.equal(
    stripMarkdown(md),
    'Summary Key point: check src/app.js and the docs. Note: done.'
  );
  assert.equal(stripMarkdown(''), '');
});

test('chunkText splits long answers on sentence or word boundaries without dropping words', () => {
  assert.deepEqual(chunkText('Short sentence.', 50), ['Short sentence.']);

  const long = 'First sentence is here. Second sentence is also here. Third sentence wraps it up.';
  const chunks = chunkText(long, 45);
  assert.ok(chunks.length >= 2);
  assert.ok(chunks.every((c) => c.length <= 45));
  assert.equal(chunks.join(' '), long);

  const singleLong = 'word '.repeat(25).trim();
  const wordChunks = chunkText(singleLong, 30);
  assert.ok(wordChunks.every((c) => c.length <= 30));
  assert.equal(wordChunks.join(' '), singleLong);
});

test('selectVoice matches exact tag first, then base language, preferring local voices', () => {
  const voices = [
    { name: 'Remote EN', lang: 'en-US', localService: false },
    { name: 'Remote IN', lang: 'en-IN', localService: false },
    { name: 'Local IN', lang: 'en-IN', localService: true },
    { name: 'Hindi', lang: 'hi-IN', localService: true },
  ];

  assert.equal(selectVoice(voices, 'en-IN').name, 'Local IN');
  assert.equal(selectVoice(voices, 'en-GB').name, 'Local IN');
  assert.equal(selectVoice(voices, 'hi-IN').name, 'Hindi');
  assert.equal(selectVoice(voices, 'te-IN'), null);

  assert.equal(getVoiceFallbackMessage([], 'te-IN'), null);
  assert.equal(getVoiceFallbackMessage(voices, 'hi-IN'), null);
  assert.match(getVoiceFallbackMessage(voices, 'te-IN'), /falling back/i);
});
