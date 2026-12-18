// OWNER: Backend & AI. MOCK for now: validates file type/size, returns a fake docId.
// TODO: call extractText(), 422 if empty, save to store/documents.js, return real charCount/preview.
const router = require('express').Router();
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = file.mimetype === 'application/pdf' || file.mimetype === 'text/plain';
    if (!ok) {
      const err = new Error('Only PDF or TXT files allowed');
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});

router.post('/', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Only PDF or TXT files allowed' });
  res.json({
    docId: 'abc123',
    fileName: req.file.originalname,
    charCount: 5421,
    preview: 'Mock preview: first 300 chars of the document will appear here...',
  });
});

module.exports = router;
