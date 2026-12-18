// OWNER: Voice. Play, pause, resume, repeat, and stop controls powered by useSpeechSynthesis.
import { useEffect, useRef } from 'react';
import useSpeechSynthesis from '../hooks/useSpeechSynthesis.js';

/** Playback controls for reading assistant answers aloud. */
export default function VoiceControls({
  text = '',
  lang = 'en-IN',
  autoPlay = false,
  synthesis,
}) {
  const internalSynthesis = useSpeechSynthesis({ lang, enabled: !synthesis });
  const tts = synthesis || internalSynthesis;
  const { supported, speaking, paused, hasSpoken, error, warning, speak, pause, resume, repeat, stop } = tts;

  const lastAutoPlayedRef = useRef('');

  useEffect(() => {
    if (!autoPlay || !text || text === lastAutoPlayedRef.current) return;
    lastAutoPlayedRef.current = text;
    speak(text, lang);
  }, [autoPlay, lang, speak, text]);

  if (!supported) {
    return (
      <span className="voice-controls-fallback" role="status">
        {error}
      </span>
    );
  }

  const canPlay = Boolean(text) && !speaking;
  const canPause = speaking && !paused;
  const canResume = paused;
  const canRepeat = Boolean(text) || hasSpoken;
  const canStop = speaking || paused;

  return (
    <div className="voice-controls" role="group" aria-label="Voice playback controls">
      <button type="button" onClick={() => speak(text, lang)} disabled={!canPlay}>
        Play
      </button>
      <button type="button" onClick={pause} disabled={!canPause}>
        Pause
      </button>
      <button type="button" onClick={resume} disabled={!canResume}>
        Resume
      </button>
      <button type="button" onClick={() => repeat(text)} disabled={!canRepeat}>
        Repeat
      </button>
      <button type="button" onClick={stop} disabled={!canStop}>
        Stop
      </button>
      {speaking && (
        <span className={`voice-status ${paused ? 'is-paused' : ''}`} role="status" aria-live="polite">
          {paused ? 'Paused' : 'Speaking...'}
        </span>
      )}
      {warning && (
        <span className="voice-warning" role="status">
          {warning}
        </span>
      )}
      {error && (
        <span className="voice-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
