// OWNER: Backend & AI. MOCK for now: returns a fixed placeholder answer.
// TODO: look up docId in store, call services/llm.js, return the real answer.
const router = require('express').Router();

router.post('/', (req, res) => {
  const { docId, question, language } = req.body || {};
  if (!docId || !question) return res.status(400).json({ error: 'docId and question are required' });
  res.json({ answer: 'This is a mock answer. Real answers come from the LLM later.', language: language || 'en-IN' });
});

module.exports = router;
