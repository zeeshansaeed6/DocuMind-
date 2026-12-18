const { test, mock, afterEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { app } = require('../app');
const dbModule = require('../store/db');
const documents = require('../store/documents');

afterEach(() => mock.restoreAll());

const CLIENT = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';
const OTHER = '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d';
const session = (id = 'chat_1', extra = {}) => ({
  docId: 'd1', fileName: 'notes.pdf', charCount: 10, preview: 'p',
  messages: [{ id: 'm1', role: 'user', text: 'hi', timestamp: '2026-01-01T00:00:00Z' }, { id: 'm2', role: 'assistant', text: 'hello', language: 'en-IN', timestamp: '2026-01-01T00:00:01Z' }],
  createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:02Z', ...extra,
});
const put = (id, body, client = CLIENT) => request(app).put(`/history/${id}`).set('X-Client-Id', client).send(body);

test('history: save, list, update and delete a session', async () => {
  assert.strictEqual((await put('chat_1', session())).status, 200);
  assert.strictEqual((await put('chat_1', session('chat_1', { updatedAt: '2026-02-02T00:00:00Z' }))).status, 200);
  const list = await request(app).get('/history').set('X-Client-Id', CLIENT);
  assert.strictEqual(list.body.sessions.length, 1);
  assert.strictEqual(list.body.sessions[0].id, 'chat_1');
  assert.strictEqual(list.body.sessions[0].updatedAt, '2026-02-02T00:00:00Z');
  assert.strictEqual(list.body.sessions[0].messages[1].language, 'en-IN');
  assert.strictEqual((await request(app).delete('/history/chat_1').set('X-Client-Id', CLIENT)).status, 200);
  assert.deepStrictEqual((await request(app).get('/history').set('X-Client-Id', CLIENT)).body, { sessions: [] });
});

test('history: one client can not see another client\'s chats', async () => {
  await put('chat_x', session('chat_x'), CLIENT);
  assert.deepStrictEqual((await request(app).get('/history').set('X-Client-Id', OTHER)).body, { sessions: [] });
  await request(app).delete('/history/chat_x').set('X-Client-Id', OTHER);
  assert.strictEqual((await request(app).get('/history').set('X-Client-Id', CLIENT)).body.sessions.length, 1);
});

test('history: rejects a missing or malformed client id and bad bodies', async () => {
  assert.strictEqual((await request(app).get('/history')).status, 400);
  assert.strictEqual((await request(app).get('/history').set('X-Client-Id', 'not-a-uuid')).status, 400);
  assert.strictEqual((await put('bad id!', session())).status, 400);
  assert.strictEqual((await put('ok_id', { ...session(), messages: 'nope' })).status, 400);
  assert.strictEqual((await put('ok_id', { ...session(), messages: [{ id: 'm', role: 'admin', text: 't' }] })).status, 400);
  assert.strictEqual((await put('ok_id', { ...session(), fileName: { $ne: 1 } })).status, 400);
});

test('history: bodies above the global 20 KB limit are accepted here (up to 1 MB)', async () => {
  const long = session('chat_big', { messages: Array.from({ length: 30 }, (_, i) => ({ id: 'm' + i, role: 'user', text: 'x'.repeat(2000), timestamp: 't' })) });
  assert.strictEqual((await put('chat_big', long)).status, 200);
});

test('incognito uploads are never written to MongoDB, normal ones are', async () => {
  const inserted = [];
  mock.method(dbModule, 'getDb', () => ({ collection: () => ({ insertOne: async (doc) => inserted.push(doc), findOne: async () => null }) }));
  const normal = await documents.add('a.txt', 'saved text');
  const priv = await documents.add('b.txt', 'private text', { persist: false });
  assert.strictEqual(inserted.length, 1);
  assert.strictEqual(inserted[0]._id, normal);
  assert.ok((await documents.get(priv)).text === 'private text'); // still usable from memory
});

test('a document missing from memory is read from MongoDB', async () => {
  mock.method(dbModule, 'getDb', () => ({ collection: () => ({ findOne: async ({ _id }) => (_id === 'stored' ? { fileName: 'f.pdf', text: 'from db' } : null) }) }));
  assert.deepStrictEqual(await documents.get('stored'), { fileName: 'f.pdf', text: 'from db' });
  assert.strictEqual(await documents.get('nope'), undefined);
});

test('upload form field incognito=true is accepted', async () => {
  const res = await request(app).post('/upload').field('incognito', 'true').attach('file', Buffer.from('private'), { filename: 'p.txt', contentType: 'text/plain' });
  assert.strictEqual(res.status, 200);
});
