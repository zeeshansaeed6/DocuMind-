// OWNER: Backend & AI. Text-to-speech through ElevenLabs. The key stays here and never reaches the browser.
const { httpError } = require('../utils/http');

const MAX_TTS_CHARS = 2500; // keeps one request cheap: ElevenLabs bills per character
const DEFAULT_VOICE = 'EXAVITQu4vr4xnSDxMaL'; // premade voice "Sarah": free plans cannot use library voices through the API. Set ELEVENLABS_VOICE_ID to change it

const isEnabled = () => Boolean(process.env.ELEVENLABS_API_KEY);

// When ElevenLabs says the credits are used up, stop calling it for a while: every call would fail anyway.
const QUOTA_COOLDOWN_MS = 10 * 60 * 1000;
let quotaUntil = 0;
const resetQuotaCooldown = () => {
  quotaUntil = 0;
};
const QUOTA_ERROR = () => httpError(503, 'Voice quota reached, using the default voice');

async function synthesize(text) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw httpError(503, 'Voice service is not configured');
  if (Date.now() < quotaUntil) throw QUOTA_ERROR();
  const voice = encodeURIComponent(process.env.ELEVENLABS_VOICE_ID || DEFAULT_VOICE);
  const timeout = Number(process.env.LLM_TIMEOUT_MS) || 30000;

  let res;
  try {
    res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2' }),
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw httpError(504, 'Voice service timed out');
  }
  if (!res.ok) {
    console.error('TTS error: upstream status', res.status); // status only: never log the key or the text
    // ElevenLabs reports used-up credits as quota_exceeded (usually HTTP 401) or payment_required (402).
    const detail = await res.text().catch(() => '');
    if (res.status === 402 || /quota_exceeded/i.test(detail)) {
      quotaUntil = Date.now() + QUOTA_COOLDOWN_MS;
      throw QUOTA_ERROR();
    }
    if (res.status === 429) throw httpError(503, 'Voice service is busy, try again shortly');
    throw httpError(502, 'Voice service could not read this answer');
  }
  return Buffer.from(await res.arrayBuffer());
}

module.exports = { synthesize, isEnabled, resetQuotaCooldown, MAX_TTS_CHARS };
