import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annotateLanguages, DEFAULT_LANGUAGES, resolveLanguage } from '../src/utils/voiceSupport.js';

const BACKEND_LANG_PATTERN = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;

test('DEFAULT_LANGUAGES codes are unique and match backend /ask language validation', () => {
  assert.ok(DEFAULT_LANGUAGES.length >= 12);
  const codes = new Set();
  for (const item of DEFAULT_LANGUAGES) {
    assert.match(item.code, BACKEND_LANG_PATTERN);
    assert.ok(!codes.has(item.code), `Duplicate language code: ${item.code}`);
    codes.add(item.code);
  }
  for (const expected of ['en-IN', 'hi-IN', 'es-ES', 'fr-FR', 'de-DE', 'ja-JP']) {
    assert.ok(codes.has(expected), `Missing expected language: ${expected}`);
  }
});

test('annotateLanguages leaves voiceAvailable null before voices load and detects missing voices once loaded', () => {
  const beforeLoad = annotateLanguages(DEFAULT_LANGUAGES, []);
  assert.ok(beforeLoad.every((item) => item.voiceAvailable === null));

  const voices = [
    { name: 'English', lang: 'en-IN', localService: true },
    { name: 'Hindi', lang: 'hi-IN', localService: true },
  ];
  const afterLoad = annotateLanguages(DEFAULT_LANGUAGES, voices);
  assert.equal(afterLoad.find((x) => x.code === 'en-IN').voiceAvailable, true);
  assert.equal(afterLoad.find((x) => x.code === 'hi-IN').voiceAvailable, true);
  assert.equal(afterLoad.find((x) => x.code === 'ur-IN').voiceAvailable, false);
  assert.equal(afterLoad.find((x) => x.code === 'te-IN').voiceAvailable, false);
});

test('resolveLanguage accepts value, language or lang, in that order, and defaults to en-IN', () => {
  assert.equal(resolveLanguage({ language: 'hi-IN' }), 'hi-IN');
  assert.equal(resolveLanguage({ lang: 'te-IN' }), 'te-IN');
  assert.equal(resolveLanguage({ value: 'ur-IN', language: 'hi-IN' }), 'ur-IN');
  assert.equal(resolveLanguage({}), 'en-IN');
  assert.equal(resolveLanguage(), 'en-IN');
});
