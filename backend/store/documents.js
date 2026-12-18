// OWNER: Backend & AI. In-memory document store with TTL and a size cap.
// shortcut: lost on restart and not shared across processes; swap for MongoDB/Redis if that matters.
const crypto = require('crypto');

const documents = new Map(); // docId -> { fileName, text, createdAt }
const ttlMs = () => (Number(process.env.DOC_TTL_MINUTES) || 120) * 60 * 1000;
const MAX_DOCS = 200;

function sweep() {
  const cutoff = Date.now() - ttlMs();
  for (const [id, doc] of documents) if (doc.createdAt < cutoff) documents.delete(id);
}

function add(fileName, text) {
  sweep();
  if (documents.size >= MAX_DOCS) documents.delete(documents.keys().next().value); // evict oldest
  const docId = crypto.randomUUID();
  documents.set(docId, { fileName, text, createdAt: Date.now() });
  return docId;
}

function get(docId) {
  const doc = documents.get(docId);
  if (doc && doc.createdAt < Date.now() - ttlMs()) {
    documents.delete(docId);
    return undefined;
  }
  return doc;
}

setInterval(sweep, 10 * 60 * 1000).unref();

module.exports = { add, get };
