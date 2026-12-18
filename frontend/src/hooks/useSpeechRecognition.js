// OWNER: Voice. Wraps the browser SpeechRecognition / webkitSpeechRecognition API.
import { useCallback, useEffect, useRef, useState } from 'react';

const ERROR_MESSAGES = {
  'not-allowed': 'Microphone permission denied. Please allow mic access or type your question.',
  'service-not-allowed': 'Microphone permission denied. Please allow mic access or type your question.',
  'audio-capture': 'No microphone found. Please check your device or type your question.',
  'no-speech': 'No speech detected. Please try speaking again.',
  network: 'Speech recognition network error. Please try again or type your question.',
  'language-not-supported': 'Selected language is not supported for voice input in this browser.',
};

const UNSUPPORTED_MESSAGE = 'Voice input is not supported in this browser. Please type your question.';

/** Return the browser SpeechRecognition constructor, or null if unsupported. */
export function getSpeechRecognition() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

/** Map a SpeechRecognition error code to a user-friendly fallback message. */
export function mapSpeechError(code) {
  if (code === 'aborted') return null;
  return ERROR_MESSAGES[code] || 'Voice input failed. Please try again or type your question.';
}

/** Combine finalized and interim SpeechRecognitionResult items into a live transcript. */
export function extractTranscript(results) {
  const finalParts = [];
  const interimParts = [];
  for (let i = 0; i < results.length; i += 1) {
    const result = results[i];
    const text = (result[0]?.transcript || '').trim();
    if (!text) continue;
    if (result.isFinal) {
      finalParts.push(text);
    } else {
      interimParts.push(text);
    }
  }
  const finalText = finalParts.join(' ');
  const interimText = interimParts.join(' ');
  const combined = [finalText, interimText].filter(Boolean).join(' ');
  return {
    combined,
    finalText,
    interimText,
    isFinal: interimParts.length === 0 && finalParts.length > 0,
  };
}

/** React hook for speech-to-text input with live transcripts and fallback error handling. */
export default function useSpeechRecognition({
  lang = 'en-IN',
  continuous = false,
  interimResults = true,
  onTranscript,
  onEnd,
  onStart,
} = {}) {
  const supported = getSpeechRecognition() !== null;
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(supported ? null : UNSUPPORTED_MESSAGE);

  const recognitionRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const stoppedManuallyRef = useRef(false);
  const callbacksRef = useRef({ onTranscript, onEnd, onStart });
  callbacksRef.current = { onTranscript, onEnd, onStart };

  const cleanupRecognition = useCallback((recognition) => {
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
  }, []);

  const stop = useCallback(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      setListening(false);
      return;
    }
    stoppedManuallyRef.current = true;
    try {
      recognition.stop();
    } catch {
      // Ignore stop errors if recognition already ended.
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) {
      setError(UNSUPPORTED_MESSAGE);
      setListening(false);
      return false;
    }

    if (recognitionRef.current) {
      cleanupRecognition(recognitionRef.current);
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors on stale instances.
      }
      recognitionRef.current = null;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;

    stoppedManuallyRef.current = false;
    latestTranscriptRef.current = '';
    setTranscript('');
    setError(null);

    recognition.onstart = () => {
      setListening(true);
      callbacksRef.current.onStart?.();
    };

    recognition.onresult = (event) => {
      const parsed = extractTranscript(event.results);
      latestTranscriptRef.current = parsed.combined;
      setTranscript(parsed.combined);
      callbacksRef.current.onTranscript?.(parsed.combined, parsed);
    };

    recognition.onerror = (event) => {
      const message = mapSpeechError(event.error);
      if (message) setError(message);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      cleanupRecognition(recognition);
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
      if (!stoppedManuallyRef.current && latestTranscriptRef.current) {
        callbacksRef.current.onEnd?.(latestTranscriptRef.current);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch {
      setError('Could not start voice input. Please try again or type your question.');
      setListening(false);
      cleanupRecognition(recognition);
      recognitionRef.current = null;
      return false;
    }
  }, [cleanupRecognition, continuous, interimResults, lang]);

  const toggle = useCallback(() => {
    if (listening) {
      stop();
      return false;
    }
    return start();
  }, [listening, start, stop]);

  const resetTranscript = useCallback(() => {
    latestTranscriptRef.current = '';
    setTranscript('');
  }, []);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      if (!recognition) return;
      stoppedManuallyRef.current = true;
      cleanupRecognition(recognition);
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors during unmount.
      }
      recognitionRef.current = null;
    };
  }, [cleanupRecognition]);

  return {
    supported,
    listening,
    transcript,
    error,
    start,
    stop,
    toggle,
    resetTranscript,
  };
}
