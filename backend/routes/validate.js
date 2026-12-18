// Request validation shared by /ask and /insights.
const documents = require('../store/documents');
const { httpError } = require('../utils/http');

async function requireDocument(body) {
  const docId = body?.docId;
  if (typeof docId !== 'string' || !docId) throw httpError(400, 'docId is required');
  const doc = await documents.get(docId);
  if (!doc) throw httpError(404, 'Document not found or expired. Please upload it again.');
  return doc;
}

function readLanguage(body) {
  const language = body?.language ?? 'en-IN';
  if (typeof language !== 'string' || !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(language)) {
    throw httpError(400, 'language must be a code like en-IN or hi-IN');
  }
  return language;
}

module.exports = { requireDocument, readLanguage };
