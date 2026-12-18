// OWNER: Frontend UI. All backend calls live here. No API keys in the frontend.
const API = (import.meta.env?.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

async function handle(res) {
  let data = {};
  const raw = await res.text();
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** Upload a PDF or TXT file to POST /upload. */
export async function uploadFile(file, { incognito = false } = {}) {
  const form = new FormData();
  if (incognito) form.append('incognito', 'true'); // the server then keeps this document in memory only
  form.append('file', file);
  let res;
  try {
    res = await fetch(`${API}/upload`, { method: 'POST', body: form });
  } catch {
    throw new Error('Cannot reach backend server. Make sure the backend is running.');
  }
  return handle(res);
}

/** Ask a question grounded in docId via POST /ask. */
export async function askQuestion(docId, question, language = 'en-IN') {
  let res;
  try {
    res = await fetch(`${API}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docId, question, language }),
    });
  } catch {
    throw new Error('Cannot reach backend server. Make sure the backend is running.');
  }
  return handle(res);
}

/** Get summary, key points, roles, action items and deadlines via POST /insights. */
export async function getInsights(docId, language = 'en-IN') {
  let res;
  try {
    res = await fetch(`${API}/insights`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docId, language }),
    });
  } catch {
    throw new Error('Cannot reach backend server. Make sure the backend is running.');
  }
  return handle(res);
}

// Anonymous per-browser id. It is not a login: it only keeps this browser's saved chats apart from other people's.
function getClientId() {
  const KEY = 'documind_client_id';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return saved;
  } catch {
    // storage blocked: fall through to a fresh id
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // keep going without saving it
  }
  return id;
}

const historyHeaders = () => ({ 'Content-Type': 'application/json', 'X-Client-Id': getClientId() });

/** Ask the backend to read text aloud. Returns an audio Blob; throws an Error with .status when it cannot. */
export async function fetchSpeech(text) {
  const res = await fetch(`${API}/speak`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
  if (!res.ok) {
    let message = 'Voice unavailable';
    try {
      message = (await res.json()).error || message;
    } catch {
      // body was not JSON
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }
  return res.blob();
}

// The three history calls never throw: if the server is unreachable, LocalStorage keeps working on its own.
export async function fetchHistory() {
  try {
    const res = await fetch(`${API}/history`, { headers: historyHeaders() });
    if (!res.ok) return null;
    return (await res.json()).sessions ?? null;
  } catch {
    return null;
  }
}

export async function saveSessionRemote(session) {
  try {
    await fetch(`${API}/history/${encodeURIComponent(session.id)}`, {
      method: 'PUT',
      headers: historyHeaders(),
      body: JSON.stringify(session),
    });
  } catch {
    // offline: the copy in LocalStorage is still there
  }
}

export async function deleteSessionRemote(sessionId) {
  try {
    await fetch(`${API}/history/${encodeURIComponent(sessionId)}`, { method: 'DELETE', headers: historyHeaders() });
  } catch {
    // offline: it is already gone from this browser
  }
}
