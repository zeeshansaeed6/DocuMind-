// OWNER: Frontend UI. All backend calls live here. No API keys in the frontend.
const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function handle(res) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export async function uploadFile(file) {
  const form = new FormData();
  form.append('file', file);
  return handle(await fetch(`${API}/upload`, { method: 'POST', body: form }));
}

export async function askQuestion(docId, question, language = 'en-IN') {
  return handle(
    await fetch(`${API}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ docId, question, language }),
    })
  );
}
