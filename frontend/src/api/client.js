// OWNER: Frontend UI. All backend calls live here. No API keys in the frontend.
const API = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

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
export async function uploadFile(file) {
  const form = new FormData();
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
