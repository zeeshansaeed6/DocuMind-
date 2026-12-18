// OWNER: Backend & AI. POST /upload: validate, extract text, store it, return a docId.
const path = require('path');
const router = require('express').Router();
const multer = require('multer');
const { extractText } = require('../services/extractText');
const documents = require('../store/documents');
const { httpError, wrap } = require('../utils/http');

const KINDS = { '.pdf': ['pdf', 'application/pdf'], '.txt': ['txt', 'text/plain'] };

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    const entry = KINDS[path.extname(file.originalname).toLowerCase()];
    if (!entry || entry[1] !== file.mimetype) return cb(httpError(400, 'Only PDF or TXT files allowed'));
    cb(null, true);
  },
});

router.post(
  '/',
  upload.single('file'),
  wrap(async (req, res) => {
    if (!req.file) throw httpError(400, 'Only PDF or TXT files allowed');
    const text = await extractText(req.file.buffer, KINDS[path.extname(req.file.originalname).toLowerCase()][0]);
    const fileName = path.basename(req.file.originalname).replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 200); // never used as a path; cleaned for storage and display
    const docId = await documents.add(fileName, text, { persist: req.body?.incognito !== 'true' });
    res.json({ docId, fileName, charCount: text.length, preview: text.slice(0, 300) });
  })
);

module.exports = router;
