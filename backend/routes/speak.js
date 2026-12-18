// OWNER: Backend & AI. POST /speak { text } -> audio/mpeg read aloud by ElevenLabs.
const router = require('express').Router();
const { synthesize, MAX_TTS_CHARS } = require('../services/tts');
const { httpError, wrap } = require('../utils/http');

router.post(
  '/',
  wrap(async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text) throw httpError(400, 'text is required');
    if (text.length > MAX_TTS_CHARS) throw httpError(400, `text must be at most ${MAX_TTS_CHARS} characters`);
    const audio = await synthesize(text);
    res.set({ 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }).send(audio);
  })
);

module.exports = router;
