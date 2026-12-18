// OWNER: Voice. Plays natural speech from the backend (ElevenLabs) through one shared audio element,
// so any answer, the interrupt button or a new question can stop whatever is playing.
import { fetchSpeech } from '../api/client.js';

let audio = null;
let settle = null; // resolves the pending playSpeech promise with 'cancelled' when something stops the audio
let disabled = false; // the server said voice is not configured: stop asking for this session

export const serverSpeechDisabled = () => disabled;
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
    if (err?.status === 503 && /not configured/i.test(err.message || '')) disabled = true;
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
