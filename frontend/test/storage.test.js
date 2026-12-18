import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  createSession,
  deleteSessionById,
  loadHistory,
  saveHistory,
  upsertSession,
} from '../src/utils/storage.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
}

test('loadHistory returns empty array when storage is empty or malformed', () => {
  const storage = createMemoryStorage();
  assert.deepEqual(loadHistory(storage), []);

  storage.setItem(STORAGE_KEY, '{bad json');
  assert.deepEqual(loadHistory(storage), []);

  storage.setItem(STORAGE_KEY, JSON.stringify([{ invalid: true }]));
  assert.deepEqual(loadHistory(storage), []);
});

test('saveHistory and loadHistory round-trip valid sessions', () => {
  const storage = createMemoryStorage();
  const session = createSession({
    docId: 'doc-1',
    fileName: 'resume.pdf',
    charCount: 1200,
    preview: 'Sample preview',
  });
  session.messages.push({ id: 'm1', role: 'user', text: 'Summarize' });

  assert.equal(saveHistory([session], storage), true);
  const loaded = loadHistory(storage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].docId, 'doc-1');
  assert.equal(loaded[0].fileName, 'resume.pdf');
  assert.equal(loaded[0].messages[0].text, 'Summarize');
});

test('upsertSession moves updated session to front and deleteSessionById removes it', () => {
  const s1 = createSession({ docId: 'd1', fileName: 'a.txt' });
  const s2 = createSession({ docId: 'd2', fileName: 'b.txt' });
  let list = upsertSession([], s1);
  list = upsertSession(list, s2);
  assert.deepEqual(
    list.map((s) => s.id),
    [s2.id, s1.id]
  );

  const updatedS1 = { ...s1, messages: [{ id: 'm1', role: 'user', text: 'Hi' }] };
  list = upsertSession(list, updatedS1);
  assert.deepEqual(
    list.map((s) => s.id),
    [s1.id, s2.id]
  );

  list = deleteSessionById(list, s1.id);
  assert.deepEqual(
    list.map((s) => s.id),
    [s2.id]
  );
});
