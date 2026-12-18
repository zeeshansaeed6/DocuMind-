// OWNER: Voice. Mic button with listening indicator and unsupported/permission fallback messages.
import useSpeechRecognition from '../hooks/useSpeechRecognition.js';

/** Voice input toggle button ready to drop into InputBar's mic button slot. */
export default function MicButton({
  lang = 'en-IN',
  disabled = false,
  onTranscript,
  onSpeechEnd,
  onStart,
}) {
  const { supported, listening, error, toggle } = useSpeechRecognition({
    lang,
    onTranscript,
    onEnd: onSpeechEnd,
    onStart,
  });

  if (!supported) {
    return (
      <span className="mic-fallback" role="status">
        {error}
      </span>
    );
  }

  return (
    <span className="mic-control">
      <button
        type="button"
        onClick={toggle}
        disabled={disabled}
        aria-pressed={listening}
        aria-label={listening ? 'Stop voice input' : 'Start voice input'}
        title={listening ? 'Stop listening' : 'Speak your question'}
      >
        {listening ? 'Stop Mic' : 'Mic'}
      </button>
      {listening && (
        <span className="mic-listening-indicator" role="status" aria-live="polite">
          Listening...
        </span>
      )}
      {error && (
        <span className="mic-error" role="alert">
          {error}
        </span>
      )}
    </span>
  );
}
