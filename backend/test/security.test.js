const { test } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const { app } = require('../app');

test('does not advertise Express and sets security headers', async () => {
  const res = await request(app).get('/health');
  assert.strictEqual(res.headers['x-powered-by'], undefined);
  assert.ok(res.headers['content-security-policy']);
  assert.ok(res.headers['strict-transport-security']);
  assert.strictEqual(res.headers['x-content-type-options'], 'nosniff');
  assert.ok(res.headers['referrer-policy']);
});

test('CORS: allowed origin is echoed, other origins get no CORS header, never credentials', async () => {
  const ok = await request(app).get('/health').set('Origin', 'http://localhost:5173');
  assert.strictEqual(ok.headers['access-control-allow-origin'], 'http://localhost:5173');
  assert.strictEqual(ok.headers['access-control-allow-credentials'], undefined);
  const bad = await request(app).get('/health').set('Origin', 'https://evil.example');
  assert.strictEqual(bad.headers['access-control-allow-origin'], undefined);
});

test('CORS preflight only allows the methods and headers the app uses', async () => {
  const res = await request(app)
    .options('/history/x')
    .set('Origin', 'http://localhost:5173')
    .set('Access-Control-Request-Method', 'PUT')
    .set('Access-Control-Request-Headers', 'x-client-id,content-type');
  assert.strictEqual(res.headers['access-control-allow-methods'], 'GET,POST,PUT,DELETE');
  assert.strictEqual(res.headers['access-control-allow-headers'], 'Content-Type,X-Client-Id');
});

test('a malformed multipart upload is a clean 400, not a 500', async () => {
  const res = await request(app).post('/upload').attach('file', Buffer.from('hello world'), { filename: 'a\u0007b.txt', contentType: 'text/plain' });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(res.body, { error: 'Malformed upload' });
});

test('path parts never survive in the stored file name', async () => {
  const res = await request(app).post('/upload').attach('file', Buffer.from('hello world'), { filename: '../../etc/passwd.txt', contentType: 'text/plain' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.fileName, 'passwd.txt');
});

test('errors never leak stack traces or paths', async () => {
  const res = await request(app).post('/ask').set('Content-Type', 'application/json').send('{bad json');
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(Object.keys(res.body), ['error']);
  assert.ok(!/at |node_modules|\\\\|\.js/.test(res.body.error));
});

test('in production only FRONTEND_URL is an allowed origin', async () => {
  const saved = { env: process.env.NODE_ENV, url: process.env.FRONTEND_URL };
  process.env.NODE_ENV = 'production';
  process.env.FRONTEND_URL = 'https://documind-demo.vercel.app';
  try {
    delete require.cache[require.resolve('../app')];
    const { app: prodApp } = require('../app');
    const ok = await request(prodApp).get('/health').set('Origin', 'https://documind-demo.vercel.app');
    assert.strictEqual(ok.headers['access-control-allow-origin'], 'https://documind-demo.vercel.app');
    const local = await request(prodApp).get('/health').set('Origin', 'http://localhost:5173');
    assert.strictEqual(local.headers['access-control-allow-origin'], undefined);
  } finally {
    process.env.NODE_ENV = saved.env;
    if (saved.url === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = saved.url;
    delete require.cache[require.resolve('../app')];
  }
});
