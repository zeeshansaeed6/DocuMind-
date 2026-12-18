const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { app } = require('../app');

const audio = Buffer.from([0x49, 0x44, 0x33, 1, 2, 3]);
const upstream = (status, body = audio, text = '') => async () => ({ ok: status < 400, status, arrayBuffer: async () => body, text: async () => text });
const { resetQuotaCooldown } = require('../services/tts');
const post = (body) => request(app).post('/speak').send(body);

beforeEach(() => {
  process.env.ELEVENLABS_API_KEY = 'xi-test-key';
  delete process.env.ELEVENLABS_VOICE_ID;
  mock.method(console, 'error', () => {});
});
afterEach(() => {
  mock.restoreAll();
  delete process.env.ELEVENLABS_API_KEY;
  resetQuotaCooldown();
});

test('returns mp3 audio and sends the key only in the header to ElevenLabs', async () => {
  const f = mock.method(globalThis, 'fetch', upstream(200));
  const res = await post({ text: 'Hello there.' });
  assert.strictEqual(res.status, 200);
  assert.match(res.headers['content-type'], /audio\/mpeg/);
  assert.deepStrictEqual(Buffer.from(res.body), audio);
  const [url, opts] = f.mock.calls[0].arguments;
  assert.match(url, /^https:\/\/api\.elevenlabs\.io\/v1\/text-to-speech\//);
  assert.ok(!url.includes('xi-test-key'));
  assert.strictEqual(opts.headers['xi-api-key'], 'xi-test-key');
  assert.strictEqual(JSON.parse(opts.body).text, 'Hello there.');
});

test('503 when no key is configured, so the frontend can fall back to the browser voice', async () => {
  delete process.env.ELEVENLABS_API_KEY;
  const f = mock.method(globalThis, 'fetch', upstream(200));
  const res = await post({ text: 'Hi' });
  assert.strictEqual(res.status, 503);
  assert.strictEqual(f.mock.callCount(), 0);
});

test('rejects missing, non-string, empty and over-long text without calling the API', async () => {
  const f = mock.method(globalThis, 'fetch', upstream(200));
  for (const body of [{}, { text: 42 }, { text: '   ' }, { text: { $ne: 1 } }, { text: 'a'.repeat(2501) }]) {
    assert.strictEqual((await post(body)).status, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.strictEqual(f.mock.callCount(), 0);
});

test('upstream failures become safe errors that do not leak the key', async () => {
  mock.method(globalThis, 'fetch', upstream(401));
  const bad = await post({ text: 'Hi' });
  assert.strictEqual(bad.status, 502);
  assert.ok(!JSON.stringify(bad.body).includes('xi-test-key'));
  mock.restoreAll();
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', upstream(429));
  const busy = await post({ text: 'Hi' });
  assert.strictEqual(busy.status, 503);
  assert.match(busy.body.error, /busy/);
});

test('when credits run out it answers 503 and stops calling ElevenLabs for a while', async () => {
  const f = mock.method(globalThis, 'fetch', upstream(401, audio, '{"detail":{"status":"quota_exceeded"}}'));
  const first = await post({ text: 'Hi' });
  assert.strictEqual(first.status, 503);
  assert.match(first.body.error, /quota/i);
  const second = await post({ text: 'Hi again' });
  assert.strictEqual(second.status, 503);
  assert.strictEqual(f.mock.callCount(), 1); // the second request never reached ElevenLabs
  resetQuotaCooldown();
  mock.restoreAll();
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', upstream(200));
  assert.strictEqual((await post({ text: 'Hi' })).status, 200); // recovers after the cooldown is cleared
});
