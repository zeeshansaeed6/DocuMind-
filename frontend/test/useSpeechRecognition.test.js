import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  extractTranscript,
  getSpeechRecognition,
  mapSpeechError,
} from '../src/hooks/useSpeechRecognition.js';

const originalWindow = globalThis.window;

afterEach(() => {
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
});

test('getSpeechRecognition detects standard and webkit constructors and returns null when unsupported', () => {
  delete globalThis.window;
  assert.equal(getSpeechRecognition(), null);

  globalThis.window = {};
  assert.equal(getSpeechRecognition(), null);

  function StandardSR() {}
  function WebkitSR() {}

  globalThis.window = { webkitSpeechRecognition: WebkitSR };
  assert.equal(getSpeechRecognition(), WebkitSR);

  globalThis.window = { SpeechRecognition: StandardSR, webkitSpeechRecognition: WebkitSR };
  assert.equal(getSpeechRecognition(), StandardSR);
});

test('mapSpeechError returns user-friendly messages and ignores aborted', () => {
  assert.equal(mapSpeechError('aborted'), null);
  assert.match(mapSpeechError('not-allowed'), /permission denied/i);
  assert.match(mapSpeechError('service-not-allowed'), /permission denied/i);
  assert.match(mapSpeechError('audio-capture'), /no microphone/i);
  assert.match(mapSpeechError('no-speech'), /no speech/i);
  assert.match(mapSpeechError('unknown-code'), /type your question/i);
});

test('extractTranscript combines finalized and interim segments cleanly', () => {
  const results = [
    { isFinal: true, 0: { transcript: 'Give me' } },
    { isFinal: true, 0: { transcript: 'interview' } },
    { isFinal: false, 0: { transcript: 'questions' } },
  ];
  assert.deepEqual(extractTranscript(results), {
    combined: 'Give me interview questions',
    finalText: 'Give me interview',
    interimText: 'questions',
    isFinal: false,
  });

  const finalOnly = [{ isFinal: true, 0: { transcript: 'Done' } }];
  assert.deepEqual(extractTranscript(finalOnly), {
    combined: 'Done',
    finalText: 'Done',
    interimText: '',
    isFinal: true,
  });
});
