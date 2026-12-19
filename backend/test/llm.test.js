const { test, mock, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert');
const llm = require('../services/llm');

const reply = (status, body) => async () => ({ ok: status < 400, status, json: async () => body });
const gemini = (text) => ({ candidates: [{ content: { parts: [{ text }] } }] });
const input = { documentText: 'Dev fixes the bug.', question: 'Who fixes it?', language: 'en-IN' };

beforeEach(() => {
  Object.assign(process.env, { LLM_PROVIDER: 'gemini', GEMINI_API_KEY: 'test-key', GEMINI_MODEL: 'm' });
  mock.method(console, 'error', () => {});
});
afterEach(() => mock.restoreAll());

test('gemini: sends key in header, wraps document, returns answer', async () => {
  const f = mock.method(globalThis, 'fetch', reply(200, gemini('Dev.')));
  const out = await llm.generateAnswer(input);
  const [url, opts] = f.mock.calls[0].arguments;
  assert.strictEqual(out.answer, 'Dev.');
  assert.ok(!url.includes('test-key'));
  assert.strictEqual(opts.headers['x-goog-api-key'], 'test-key');
  assert.match(opts.body, /<document>\\nDev fixes the bug\./);
  assert.match(opts.body, /English/);
});

test('counting questions get exact counts added to the prompt', async () => {
  const f = mock.method(globalThis, 'fetch', reply(200, gemini('3')));
  await llm.generateAnswer({ documentText: 'Zeeshan, hi.\nZeeshan again.', question: 'How many times was Zeeshan mentioned?', language: 'en-IN' });
  assert.match(f.mock.calls[0].arguments[1].body, /EXACT COUNTS[^]*zeeshan.*2 occurrences/);
});

test('non-Latin languages ask for their own script', async () => {
  const f = mock.method(globalThis, 'fetch', reply(200, gemini('ok')));
  await llm.generateAnswer({ ...input, language: 'ur-IN' });
  await llm.generateAnswer({ ...input, language: 'en-IN' });
  assert.match(f.mock.calls[0].arguments[1].body, /Arabic-style letters/);
  assert.doesNotMatch(f.mock.calls[1].arguments[1].body, /written in .* script/);
});

test('openai: uses bearer auth and chat messages', async () => {
  process.env.LLM_PROVIDER = 'openai';
  process.env.OPENAI_API_KEY = 'k2';
  process.env.OPENAI_MODEL = 'm2';
  const f = mock.method(globalThis, 'fetch', reply(200, { choices: [{ message: { content: 'Dev.' } }] }));
  assert.strictEqual((await llm.generateAnswer(input)).answer, 'Dev.');
  assert.strictEqual(f.mock.calls[0].arguments[1].headers.Authorization, 'Bearer k2');
});

test('maps provider failures to safe statuses', async () => {
  for (const [from, to] of [[429, 429], [401, 500], [404, 500], [503, 502]]) {
    mock.method(globalThis, 'fetch', reply(from, { error: { message: 'detail with key' } }));
    await assert.rejects(llm.generateAnswer(input), (e) => e.status === to && !/key/.test(e.message));
  }
});

test('timeout returns 504', async () => {
  mock.method(globalThis, 'fetch', async () => {
    throw Object.assign(new Error('t'), { name: 'TimeoutError' });
  });
  await assert.rejects(llm.generateAnswer(input), (e) => e.status === 504);
});

test('empty response is retried once, then fails', async () => {
  const f = mock.method(globalThis, 'fetch', reply(200, gemini('')));
  await assert.rejects(llm.generateAnswer(input), (e) => e.status === 502);
  assert.strictEqual(f.mock.calls.length, 2);
  mock.restoreAll();
  const answers = [gemini(''), gemini('ok')];
  mock.method(globalThis, 'fetch', async () => ({ ok: true, status: 200, json: async () => answers.shift() }));
  assert.strictEqual((await llm.generateAnswer(input)).answer, 'ok');
});

test('long documents keep start and end and are flagged truncated', () => {
  process.env.MAX_DOC_CHARS = '100';
  const { documentText, truncated } = llm.fitDocument('A'.repeat(70) + 'M'.repeat(500) + 'Z'.repeat(30));
  delete process.env.MAX_DOC_CHARS;
  assert.ok(truncated);
  assert.ok(documentText.startsWith('A'.repeat(70)) && documentText.endsWith('Z'.repeat(30)));
  assert.match(documentText, /omitted/);
});

test('parseInsights repairs fenced JSON and falls back on garbage', () => {
  const fenced = '```json\n{"summary":"s","keyPoints":["a"],"roles":"oops","actionItems":[{"o":"x"}]}\n```';
  const ok = llm.parseInsights(fenced);
  assert.deepStrictEqual([ok.summary, ok.keyPoints, ok.roles, ok.deadlines], ['s', ['a'], [], []]);
  assert.strictEqual(ok.actionItems[0], '{"o":"x"}');
  assert.deepStrictEqual(llm.parseInsights('not json'), { summary: 'not json', keyPoints: [], roles: [], actionItems: [], deadlines: [] });
});

test('assertConfig fails fast when the key or model is missing', () => {
  delete process.env.GEMINI_API_KEY;
  assert.throws(() => llm.assertConfig(), /GEMINI_API_KEY/);
  process.env.LLM_PROVIDER = 'bogus';
  assert.throws(() => llm.assertConfig(), /LLM_PROVIDER/);
});

test('citations: verified quotes are split from the answer, invented ones dropped', async () => {
  mock.method(globalThis, 'fetch', reply(200, gemini('Dev.\nQUOTE: "Dev  fixes the bug."\nQUOTE: Dev made it up entirely')));
  const out = await llm.generateAnswer(input);
  assert.strictEqual(out.answer, 'Dev.');
  assert.deepStrictEqual(out.sources, ['Dev  fixes the bug.']);
});

test('ocrPdf: sends the PDF inline to gemini and returns text; failure gives empty string', async () => {
  const f = mock.method(globalThis, 'fetch', reply(200, gemini('Scanned text')));
  assert.strictEqual(await llm.ocrPdf(Buffer.from('%PDF-x')), 'Scanned text');
  assert.strictEqual(JSON.parse(f.mock.calls[0].arguments[1].body).contents[0].parts[0].inlineData.mimeType, 'application/pdf');
  mock.restoreAll();
  mock.method(console, 'error', () => {});
  mock.method(globalThis, 'fetch', reply(500, {}));
  assert.strictEqual(await llm.ocrPdf(Buffer.from('%PDF-x')), '');
});
