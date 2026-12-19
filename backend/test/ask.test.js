const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { app } = require('../app');
const llm = require('../services/llm');

afterEach(() => mock.restoreAll());

async function uploadDoc(text = 'Maya will send the timeline by 17 March.') {
  const res = await request(app).post('/upload').attach('file', Buffer.from(text), { filename: 'n.txt', contentType: 'text/plain' });
  return res.body.docId;
}
const ask = (body) => request(app).post('/ask').send(body);

test('/ask success returns answer and language (LLM mocked)', async () => {
  const gen = mock.method(llm, 'generateAnswer', async () => ({ answer: 'Maya sends it.', truncated: false }));
  const docId = await uploadDoc();
  const res = await ask({ docId, question: 'Who sends the timeline?' });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body, { answer: 'Maya sends it.', language: 'en-IN' });
  assert.match(gen.mock.calls[0].arguments[0].documentText, /Maya/);
});

test('/ask passes the language through and reports truncation', async () => {
  mock.method(llm, 'generateAnswer', async () => ({ answer: 'ठीक है', truncated: true }));
  const res = await ask({ docId: await uploadDoc(), question: 'Summarize', language: 'hi-IN' });
  assert.strictEqual(res.body.language, 'hi-IN');
  assert.strictEqual(res.body.truncated, true);
});

test('/ask unknown docId returns 404', async () => {
  const res = await ask({ docId: 'nope', question: 'hi' });
  assert.strictEqual(res.status, 404);
  assert.ok(res.body.error);
});

test('/ask validates input', async () => {
  const docId = await uploadDoc();
  assert.strictEqual((await ask({ docId })).status, 400);
  assert.strictEqual((await ask({ docId, question: '   ' })).status, 400);
  assert.strictEqual((await ask({ docId, question: 'x'.repeat(2001) })).status, 400);
  assert.strictEqual((await ask({ question: 'hi' })).status, 400);
  assert.strictEqual((await ask({ docId, question: 'hi', language: 'not a code!' })).status, 400);
});

test('/ask returns provider errors in { error } shape', async () => {
  mock.method(llm, 'generateAnswer', async () => {
    throw Object.assign(new Error('The AI service is busy right now.'), { status: 429 });
  });
  const res = await ask({ docId: await uploadDoc(), question: 'hi' });
  assert.strictEqual(res.status, 429);
  assert.deepStrictEqual(Object.keys(res.body), ['error']);
});

test('/ask shows our own 5xx messages to the client', async () => {
  mock.method(llm, 'generateAnswer', async () => {
    throw Object.assign(new Error('The AI took too long to respond.'), { status: 504, expose: true });
  });
  const res = await ask({ docId: await uploadDoc(), question: 'hi' });
  assert.strictEqual(res.status, 504);
  assert.match(res.body.error, /too long/);
});

test('unexpected errors are hidden behind a generic 500', async () => {
  mock.method(console, 'error', () => {});
  mock.method(llm, 'generateAnswer', async () => {
    throw new Error('secret internal detail');
  });
  const res = await ask({ docId: await uploadDoc(), question: 'hi' });
  assert.strictEqual(res.status, 500);
  assert.ok(!res.body.error.includes('secret'));
});

test('invalid JSON body returns 400', async () => {
  const res = await request(app).post('/ask').set('Content-Type', 'application/json').send('{bad');
  assert.strictEqual(res.status, 400);
});

test('/insights returns the structured shape (LLM mocked)', async () => {
  const shape = { summary: 's', keyPoints: ['k'], roles: [], actionItems: ['Maya: send'], deadlines: ['17 March'] };
  mock.method(llm, 'generateInsights', async () => ({ ...shape, truncated: false }));
  const res = await request(app).post('/insights').send({ docId: await uploadDoc() });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body.actionItems, ['Maya: send']);
  assert.strictEqual((await request(app).post('/insights').send({ docId: 'nope' })).status, 404);
});

test('/ask returns verified sources when the model gives them', async () => {
  mock.method(llm, 'generateAnswer', async () => ({ answer: 'Maya.', sources: ['Maya will send the timeline'], truncated: false }));
  const res = await ask({ docId: await uploadDoc(), question: 'Who?' });
  assert.deepStrictEqual(res.body.sources, ['Maya will send the timeline']);
});
