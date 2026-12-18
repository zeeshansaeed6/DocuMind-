const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { app } = require('../app');

const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', name));
const upload = (buf, filename, type) => request(app).post('/upload').attach('file', buf, { filename, contentType: type });

test('GET /health', async () => {
  const res = await request(app).get('/health');
  assert.deepStrictEqual(res.body, { status: 'ok' });
});

test('uploads a TXT file', async () => {
  const res = await upload(fixture('resume.txt'), 'resume.txt', 'text/plain');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.docId);
  assert.strictEqual(res.body.fileName, 'resume.txt');
  assert.ok(res.body.charCount > 100);
  assert.ok(res.body.preview.startsWith('Aarav Mehta'));
});

test('uploads a PDF file and keeps line breaks', async () => {
  const res = await upload(fixture('resume.pdf'), 'resume.pdf', 'application/pdf');
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.preview.includes('\n'));
  assert.ok(res.body.preview.includes('Aarav Mehta'));
});

test('rejects wrong file type with 400', async () => {
  const res = await upload(Buffer.from('x'), 'pic.png', 'image/png');
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(res.body, { error: 'Only PDF or TXT files allowed' });
});

test('rejects a fake PDF and a binary .txt with 400', async () => {
  assert.strictEqual((await upload(Buffer.from('not a pdf'), 'a.pdf', 'application/pdf')).status, 400);
  assert.strictEqual((await upload(Buffer.from([0xff, 0xfe, 0, 1]), 'a.txt', 'text/plain')).status, 400);
});

test('rejects oversize file with 400', async () => {
  const res = await upload(Buffer.alloc(10 * 1024 * 1024 + 1, 'a'), 'big.txt', 'text/plain');
  assert.strictEqual(res.status, 400);
  assert.match(res.body.error, /too large/i);
});

test('empty and corrupt files return 422', async () => {
  const expected = { error: 'No readable text found in file' };
  const empty = await upload(Buffer.from('  \n '), 'e.txt', 'text/plain');
  const corrupt = await upload(Buffer.from('%PDF-1.4 garbage'), 'c.pdf', 'application/pdf');
  assert.strictEqual(empty.status, 422);
  assert.deepStrictEqual(empty.body, expected);
  assert.strictEqual(corrupt.status, 422);
  assert.deepStrictEqual(corrupt.body, expected);
});

test('missing file returns 400', async () => {
  const res = await request(app).post('/upload');
  assert.strictEqual(res.status, 400);
});

test('unknown route returns JSON 404', async () => {
  const res = await request(app).get('/nope');
  assert.strictEqual(res.status, 404);
  assert.ok(res.body.error);
});
