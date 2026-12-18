// OWNER: Backend & AI. Optional MongoDB connection. Without MONGODB_URI the app uses in-memory storage.
const dns = require('dns');
const { MongoClient } = require('mongodb');

let client = null;
let db = null;

// Documents kept in MongoDB live longer than in-memory ones so saved chats stay usable.
const docTtlSeconds = () => (Number(process.env.DOC_TTL_MINUTES) || 10080) * 60;

async function ensureTtlIndex(documents) {
  const expireAfterSeconds = docTtlSeconds();
  try {
    await documents.createIndex({ createdAt: 1 }, { expireAfterSeconds });
  } catch (err) {
    if (err.codeName !== 'IndexOptionsConflict' && err.codeName !== 'IndexKeySpecsConflict') throw err;
    try {
      await db.command({ collMod: 'documents', index: { keyPattern: { createdAt: 1 }, expireAfterSeconds } });
    } catch (e) {
      // Atlas users without collMod cannot change the expiry. The old expiry still works, so keep starting instead of crashing.
      console.warn('Could not update the document expiry index, keeping the existing one:', e.message);
    }
  }
}

async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  // Some home/campus resolvers refuse the SRV lookup that mongodb+srv:// needs (querySrv ECONNREFUSED), so use public DNS for it.
  if (uri.startsWith('mongodb+srv://') && !process.env.KEEP_SYSTEM_DNS) dns.setServers(['8.8.8.8', '1.1.1.1']);
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  db = client.db(process.env.MONGODB_DB || 'documind');
  await ensureTtlIndex(db.collection('documents'));
  await db.collection('sessions').createIndex({ clientId: 1, sessionId: 1 }, { unique: true });
  await db.collection('sessions').createIndex({ clientId: 1, updatedAt: -1 });
  return db;
}

async function closeDb() {
  await client?.close();
  client = null;
  db = null;
}

const getDb = () => db;

module.exports = { connectDb, closeDb, getDb };
