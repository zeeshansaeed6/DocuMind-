// OWNER: Backend & AI. Chat history API. Every request carries an anonymous client id; incognito chats are never sent here.
const router = require('express').Router();
const history = require('../store/history');
const { httpError, wrap } = require('../utils/http');

const CLIENT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SESSION_ID = /^[\w-]{1,64}$/;

const text = (value, max, name) => {
  if (typeof value !== 'string' || value.length > max) throw httpError(400, `${name} is invalid`);
  return value;
};

function cleanMessage(m) {
  if (!m || (m.role !== 'user' && m.role !== 'assistant')) throw httpError(400, 'message is invalid');
  return {
    id: text(m.id, 64, 'message id'),
    role: m.role,
    text: text(m.text, 20000, 'message text'),
    timestamp: text(m.timestamp ?? '', 40, 'timestamp'),
    ...(typeof m.language === 'string' && { language: text(m.language, 20, 'language') }),
    ...(m.truncated === true && { truncated: true }),
  };
}

// Copies only known fields, as plain strings and numbers, so nothing from the body reaches a database query as an operator.
function cleanSession(id, body) {
  if (!Array.isArray(body?.messages) || body.messages.length > 500) throw httpError(400, 'messages are invalid');
  return {
    id,
    docId: text(body.docId, 64, 'docId'),
    fileName: text(body.fileName, 300, 'fileName'),
    charCount: Number.isFinite(body.charCount) ? body.charCount : 0,
    preview: text(body.preview ?? '', 400, 'preview'),
    messages: body.messages.map(cleanMessage),
    createdAt: text(body.createdAt, 40, 'createdAt'),
    updatedAt: text(body.updatedAt, 40, 'updatedAt'),
  };
}

router.use((req, res, next) => {
  const clientId = req.get('x-client-id');
  if (!CLIENT_ID.test(clientId || '')) return next(httpError(400, 'Missing or invalid client id'));
  req.clientId = clientId.toLowerCase();
  next();
});

router.get('/', wrap(async (req, res) => res.json({ sessions: await history.list(req.clientId) })));

router.put(
  '/:id',
  wrap(async (req, res) => {
    if (!SESSION_ID.test(req.params.id)) throw httpError(400, 'Invalid session id');
    await history.upsert(req.clientId, cleanSession(req.params.id, req.body));
    res.json({ ok: true });
  })
);

router.delete(
  '/:id',
  wrap(async (req, res) => {
    if (!SESSION_ID.test(req.params.id)) throw httpError(400, 'Invalid session id');
    await history.remove(req.clientId, req.params.id);
    res.json({ ok: true });
  })
);

module.exports = router;
