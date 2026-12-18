// OWNER: Backend & AI. Document store: MongoDB when configured, otherwise in memory (TTL and a size cap).
// Incognito uploads (persist: false) are always memory only, even when MongoDB is connected.
// shortcut: the in-memory part is lost on restart and not shared across processes.
const crypto = require('crypto');
const dbModule = require('./db'); // called as dbModule.getDb() so tests can stub it

const memory = new Map(); // docId -> { fileName, text, createdAt (ms) }
const ttlMs = () => (Number(process.env.DOC_TTL_MINUTES) || 120) * 60 * 1000;
const MAX_DOCS = 200;

function sweep() {
  const cutoff = Date.now() - ttlMs();
  for (const [id, doc] of memory) if (doc.createdAt < cutoff) memory.delete(id);
}

async function add(fileName, text, { persist = true } = {}) {
  const docId = crypto.randomUUID();
  const db = dbModule.getDb();
  if (db && persist) {
    await db.collection('documents').insertOne({ _id: docId, fileName, text, createdAt: new Date() });
    return docId;
  }
  sweep();
  if (memory.size >= MAX_DOCS) memory.delete(memory.keys().next().value); // evict oldest
  memory.set(docId, { fileName, text, createdAt: Date.now() });
  return docId;
}

async function get(docId) {
  const doc = memory.get(docId);
  if (doc) {
    if (doc.createdAt >= Date.now() - ttlMs()) return doc;
    memory.delete(docId);
    return undefined;
  }
  const db = dbModule.getDb();
  if (!db) return undefined;
  const stored = await db.collection('documents').findOne({ _id: docId }, { projection: { fileName: 1, text: 1 } });
  return stored ? { fileName: stored.fileName, text: stored.text } : undefined;
}

setInterval(sweep, 10 * 60 * 1000).unref();

module.exports = { add, get };
