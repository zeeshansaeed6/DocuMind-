// OWNER: Backend & AI. POST /ask: answer a question grounded in a stored document.
const router = require('express').Router();
const llm = require('../services/llm');
const { httpError, wrap } = require('../utils/http');
const { requireDocument, readLanguage } = require('./validate');

router.post(
  '/',
  wrap(async (req, res) => {
    const { question } = req.body || {};
    if (typeof question !== 'string' || !question.trim()) throw httpError(400, 'question is required');
    if (question.length > 2000) throw httpError(400, 'question is too long (max 2000 characters)');
    const doc = await requireDocument(req.body);
    const language = readLanguage(req.body);
    const result = await llm.generateAnswer({ documentText: doc.text, question: question.trim(), language });
    res.json({ answer: result.answer, language, ...(result.sources?.length && { sources: result.sources }), ...(result.truncated && { truncated: true }) });
  })
);

module.exports = router;
