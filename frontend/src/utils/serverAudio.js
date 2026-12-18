// OWNER: Voice. Plays natural speech from the backend (ElevenLabs) through one shared audio element,
// so any answer, the interrupt button or a new question can stop whatever is playing.
import { fetchSpeech } from '../api/client.js';

let audio = null;
let settle = null; // resolves the pending playSpeech promise with 'cancelled' when something stops the audio
// When the server says voice is not configured, or the ElevenLabs credits are used up, stop asking and use the
// browser voice straight away. A used-up quota is retried after 10 minutes in case it was topped up.
const QUOTA_RETRY_MS = 10 * 60 * 1000;
let disabledUntil = 0;
let notice = null;

export const serverSpeechDisabled = () => Date.now() < disabledUntil;
/** A short user-facing note while the natural voice is off because of the quota, else null. */
export const serverSpeechNotice = () => (serverSpeechDisabled() ? notice : null);
export const isServerAudioActive = () => audio !== null;
export const pauseServerAudio = () => audio?.pause();
export const resumeServerAudio = () => audio?.play().catch(() => {});

export function stopServerAudio() {
  const done = settle;
  settle = null;
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    URL.revokeObjectURL(audio.src);
    audio = null;
  }
  if (done) done('cancelled');
}

/** Fetch and play speech. Resolves 'ended', 'cancelled' or 'failed' (the caller then falls back to the browser voice). */
export async function playServerSpeech(text, isCurrent) {
  let blob;
  try {
    blob = await fetchSpeech(text);
  } catch (err) {
    if (err?.status === 503 && /not configured/i.test(err.message || '')) {
      disabledUntil = Infinity;
      notice = null;
    } else if (err?.status === 503 && /quota/i.test(err.message || '')) {
      disabledUntil = Date.now() + QUOTA_RETRY_MS;
      notice = 'Natural voice limit reached, using the default voice.';
    }
    return 'failed';
  }
  if (!isCurrent()) return 'cancelled';

  stopServerAudio();
  const el = new Audio(URL.createObjectURL(blob));
  audio = el;
  return new Promise((resolve) => {
    settle = resolve;
    el.onended = () => {
      stopServerAudio();
      resolve('ended');
    };
    el.onerror = () => {
      stopServerAudio();
      resolve('failed');
    };
    el.play().catch(() => {
      stopServerAudio();
      resolve('failed'); // for example the browser blocked autoplay
    });
  });
}
