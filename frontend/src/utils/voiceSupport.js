// OWNER: Voice. Shared voice discovery and multilingual language-availability helpers.
import { getSpeechSynthesis, selectVoice } from '../hooks/useSpeechSynthesis.js';

export const DEFAULT_LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'ur-IN', label: 'Urdu' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'es-ES', label: 'Spanish' },
  { code: 'fr-FR', label: 'French' },
  { code: 'de-DE', label: 'German' },
  { code: 'pt-BR', label: 'Portuguese' },
  { code: 'ar-SA', label: 'Arabic' },
  { code: 'ja-JP', label: 'Japanese' },
  { code: 'zh-CN', label: 'Chinese' },
  { code: 'ko-KR', label: 'Korean' },
];

/** The chat UI passes the selected code as language/lang; direct users may pass value. */
export function resolveLanguage({ value, language, lang } = {}) {
  return value ?? language ?? lang ?? 'en-IN';
}

/** Subscribe to browser speechSynthesis voices and return an unsubscribe function. */
export function subscribeVoices(onVoices) {
  const synth = getSpeechSynthesis();
  if (!synth) return undefined;

  const update = () => {
    onVoices(synth.getVoices ? synth.getVoices() : []);
  };
  update();

  if (typeof synth.addEventListener === 'function') {
    synth.addEventListener('voiceschanged', update);
    return () => synth.removeEventListener('voiceschanged', update);
  }
  synth.onvoiceschanged = update;
  return () => {
    if (synth.onvoiceschanged === update) synth.onvoiceschanged = null;
  };
}

/** Annotate each language option with whether a matching TTS voice is available. */
export function annotateLanguages(languages, voices) {
  const voicesLoaded = Array.isArray(voices) && voices.length > 0;
  return languages.map((item) => ({
    ...item,
    voiceAvailable: voicesLoaded ? selectVoice(voices, item.code) !== null : null,
  }));
}
