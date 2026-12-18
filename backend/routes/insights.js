// OWNER: Backend & AI. POST /insights: summary, key points, roles, action items, deadlines.
const router = require('express').Router();
const llm = require('../services/llm');
const { wrap } = require('../utils/http');
const { requireDocument, readLanguage } = require('./validate');

router.post(
  '/',
  wrap(async (req, res) => {
    const doc = await requireDocument(req.body);
    const language = readLanguage(req.body);
    res.json(await llm.generateInsights({ documentText: doc.text, language }));
  })
);

module.exports = router;
