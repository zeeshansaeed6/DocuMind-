// OWNER: Voice. Language selector (en-IN, hi-IN, ur-IN, te-IN) for speech and /ask, with voice availability checks.
import { useEffect, useState } from 'react';
import { annotateLanguages, DEFAULT_LANGUAGES, resolveLanguage, subscribeVoices } from '../utils/voiceSupport.js';

export { annotateLanguages, DEFAULT_LANGUAGES };

/** Dropdown to pick a language for speech recognition, TTS playback, and /ask. */
export default function LanguageSelector({
  value,
  language,
  lang,
  onChange,
  voices: externalVoices,
  languages = DEFAULT_LANGUAGES,
  hideUnsupported = false,
  disabled = false,
}) {
  const current = resolveLanguage({ value, language, lang });
  const [internalVoices, setInternalVoices] = useState([]);

  useEffect(() => {
    if (Array.isArray(externalVoices)) return undefined;
    return subscribeVoices(setInternalVoices);
  }, [externalVoices]);

  const voices = Array.isArray(externalVoices) ? externalVoices : internalVoices;
  const annotated = annotateLanguages(languages, voices);
  const visible = hideUnsupported
    ? annotated.filter((item) => item.voiceAvailable !== false || item.code === current)
    : annotated;
  const selected = visible.find((item) => item.code === current) || annotated.find((item) => item.code === current);

  return (
    <span className="language-selector">
      <label htmlFor="documind-language-select">Language </label>
      <select
        id="documind-language-select"
        value={current}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
      >
        {visible.map((item) => (
          <option key={item.code} value={item.code}>
            {item.voiceAvailable === false ? `${item.label} (no voice)` : item.label}
          </option>
        ))}
      </select>
      {selected?.voiceAvailable === false && (
        <span className="language-voice-warning" role="status">
          No browser speech voice is installed for {selected.label}; text answers will still use {selected.code}.
        </span>
      )}
    </span>
  );
}
