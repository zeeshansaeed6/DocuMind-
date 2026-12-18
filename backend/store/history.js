// OWNER: Backend & AI. Chat history per anonymous client id: MongoDB when configured, otherwise in memory.
// shortcut: the client id is a random UUID kept in the browser, not a login. Anyone who has it can read that history.
const dbModule = require('./db'); // called as dbModule.getDb() so tests can stub it

const MAX_SESSIONS = 50;
const MAX_CLIENTS = 1000;
const memory = new Map(); // clientId -> Map(sessionId -> session)

const bySessionId = (clientId) => {
  if (!memory.has(clientId)) {
    if (memory.size >= MAX_CLIENTS) memory.delete(memory.keys().next().value);
    memory.set(clientId, new Map());
  }
  return memory.get(clientId);
};
const newestFirst = (a, b) => (a.updatedAt < b.updatedAt ? 1 : -1);

async function list(clientId) {
  const db = dbModule.getDb();
  if (!db) return [...(memory.get(clientId)?.values() ?? [])].sort(newestFirst);
  const rows = await db.collection('sessions').find({ clientId }).sort({ updatedAt: -1 }).limit(MAX_SESSIONS).toArray();
  return rows.map(({ sessionId, ...rest }) => ({ id: sessionId, ...rest, _id: undefined, clientId: undefined }));
}

async function upsert(clientId, session) {
  const db = dbModule.getDb();
  if (!db) {
    const sessions = bySessionId(clientId);
    sessions.set(session.id, session);
    if (sessions.size > MAX_SESSIONS) sessions.delete([...sessions.values()].sort(newestFirst).pop().id);
    return;
  }
  const { id, ...fields } = session;
  const sessions = db.collection('sessions');
  await sessions.updateOne({ clientId, sessionId: id }, { $set: fields }, { upsert: true });
  const extra = await sessions.find({ clientId }, { projection: { _id: 1 } }).sort({ updatedAt: -1 }).skip(MAX_SESSIONS).toArray();
  if (extra.length) await sessions.deleteMany({ _id: { $in: extra.map((s) => s._id) } });
}

async function remove(clientId, sessionId) {
  const db = dbModule.getDb();
  if (!db) return void memory.get(clientId)?.delete(sessionId);
  await db.collection('sessions').deleteOne({ clientId, sessionId });
}

module.exports = { list, upsert, remove };
