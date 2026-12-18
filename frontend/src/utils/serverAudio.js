// OWNER: Voice. Plays natural speech from the backend (ElevenLabs) through one shared audio element,
// so any answer, the interrupt button or a new question can stop whatever is playing.
import { fetchSpeech } from '../api/client.js';

let audio = null;
let settle = null; // resolves the pending playSpeech promise with 'cancelled' when something stops the audio
// ElevenLabs is the only voice: every answer asks the backend, nothing falls back to the browser voice.
// The last failure reason is kept so the UI can tell the user what to fix.
let lastError = null;

/** A short user-facing reason the last read-aloud request failed, else null. */
export const serverSpeechError = () => lastError;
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

/** Fetch and play speech. Resolves 'ended', 'cancelled' or 'failed' (see serverSpeechError for the reason). */
export async function playServerSpeech(text, isCurrent) {
  let blob;
  try {
    blob = await fetchSpeech(text);
  } catch (err) {
    if (err?.status === 503 && /quota/i.test(err.message || '')) {
      lastError = 'ElevenLabs voice credits are used up. Top up the plan, then press Play.';
    } else if (err?.status === 503 && /not configured/i.test(err.message || '')) {
      lastError = 'The ElevenLabs voice is not configured on the server.';
    } else if (err?.status === 429) {
      lastError = 'The voice is busy. Wait a moment, then press Play.';
    } else {
      lastError = 'Could not load the ElevenLabs voice. Check your connection, then press Play.';
    }
    return 'failed';
  }
  if (!isCurrent()) return 'cancelled';
  lastError = null;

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
      lastError = 'Could not play the audio. Press Play to try again.';
      resolve('failed');
    };
    el.play().catch(() => {
      stopServerAudio();
      lastError = 'Your browser blocked audio. Press Play to hear the answer.';
      resolve('failed');
    });
  });
}
