// OWNER: Frontend UI. LocalStorage persistence for non-incognito chat sessions.
export const STORAGE_KEY = 'documind_chat_history_v1';
const MAX_SESSIONS = 50;

function getStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

/** Load saved chat sessions from LocalStorage safely. */
export function loadHistory(storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && typeof item.fileName === 'string' && Array.isArray(item.messages)
    );
  } catch {
    return [];
  }
}

/** Save chat sessions array to LocalStorage safely. */
export function saveHistory(sessions, storageOverride) {
  const storage = getStorage(storageOverride);
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)));
    return true;
  } catch {
    return false;
  }
}

/** Create a new session object for an uploaded document. */
export function createSession({ docId, fileName, charCount = 0, preview = '' }) {
  const now = new Date().toISOString();
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return {
    id: `chat_${Date.now()}_${randomSuffix}`,
    docId,
    fileName,
    charCount,
    preview,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Insert or update a session, placing the updated session at the top. */
export function upsertSession(sessions, session) {
  const filtered = sessions.filter((item) => item.id !== session.id);
  return [session, ...filtered].slice(0, MAX_SESSIONS);
}

/** Remove a session by id. */
export function deleteSessionById(sessions, sessionId) {
  return sessions.filter((item) => item.id !== sessionId);
}

/** Combine browser and server sessions: one per id, the newer one wins, newest first. */
export function mergeSessions(local, remote) {
  const byId = new Map();
  for (const s of [...local, ...remote]) {
    const current = byId.get(s.id);
    if (!current || (s.updatedAt || '') > (current.updatedAt || '')) byId.set(s.id, s);
  }
  return [...byId.values()].sort((a, b) => ((a.updatedAt || '') < (b.updatedAt || '') ? 1 : -1)).slice(0, MAX_SESSIONS);
}
