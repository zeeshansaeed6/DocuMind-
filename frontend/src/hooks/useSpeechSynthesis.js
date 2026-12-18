// OWNER: Voice. Wraps window.speechSynthesis (speak, pause, resume, repeat, stop, language).
import { useCallback, useEffect, useRef, useState } from 'react';
import { subscribeVoices } from '../utils/voiceSupport.js';
import {
  isServerAudioActive,
  pauseServerAudio,
  playServerSpeech,
  resumeServerAudio,
  serverSpeechDisabled,
  serverSpeechNotice,
  stopServerAudio,
} from '../utils/serverAudio.js';

const UNSUPPORTED_MESSAGE = 'Voice playback is not supported in this browser.';

/** Return window.speechSynthesis when SpeechSynthesisUtterance is also available, else null. */
export function getSpeechSynthesis() {
  if (typeof window === 'undefined') return null;
  if (!window.speechSynthesis || typeof window.SpeechSynthesisUtterance === 'undefined') {
    return null;
  }
  return window.speechSynthesis;
}

/** Strip markdown formatting so answers sound natural when read aloud. */
export function stripMarkdown(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/```[\w-]*\n?/g, '')
    .replace(/```/g, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^([-*_])\1{2,}\s*$/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)([^*_]+)\1/g, '$2')
    .replace(/[*#`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Split long text at sentence or word boundaries so browsers do not cut speech off. */
export function chunkText(text, maxLength = 200) {
  const cleaned = typeof text === 'string' ? text.trim() : '';
  if (!cleaned) return [];
  if (cleaned.length <= maxLength) return [cleaned];

  const sentences = cleaned.split(/(?<=[.!?।])\s+|\n+/);
  const chunks = [];
  let current = '';

  const pushWordSplit = (segment) => {
    const words = segment.split(/\s+/);
    let line = '';
    for (const word of words) {
      if (!word) continue;
      if (word.length > maxLength) {
        if (line) {
          chunks.push(line);
          line = '';
        }
        for (let i = 0; i < word.length; i += maxLength) {
          chunks.push(word.slice(i, i + maxLength));
        }
        continue;
      }
      const next = line ? `${line} ${word}` : word;
      if (next.length <= maxLength) {
        line = next;
      } else {
        chunks.push(line);
        line = word;
      }
    }
    if (line) chunks.push(line);
  };

  for (const rawSentence of sentences) {
    const sentence = rawSentence.trim();
    if (!sentence) continue;
    if (sentence.length > maxLength) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      pushWordSplit(sentence);
      continue;
    }
    const next = current ? `${current} ${sentence}` : sentence;
    if (next.length <= maxLength) {
      current = next;
    } else {
      chunks.push(current);
      current = sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** Keep server speech under the backend limit (2500 characters), cutting at a sentence end when possible. */
export function clipForServer(text, max = 2500) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '), cut.lastIndexOf('! '), cut.lastIndexOf('। '));
  return end > max / 2 ? cut.slice(0, end + 1) : cut;
}

/** Pick the best matching voice for a BCP-47 language tag (exact match first, then base language). */
export function selectVoice(voices, lang = 'en-IN') {
  if (!Array.isArray(voices) || voices.length === 0 || !lang) return null;
  const target = lang.toLowerCase();
  const base = target.split('-')[0];

  const exact = voices.filter((v) => (v.lang || '').toLowerCase() === target);
  if (exact.length > 0) {
    return exact.find((v) => v.localService) || exact[0];
  }

  const partial = voices.filter((v) => {
    const vLang = (v.lang || '').toLowerCase();
    return vLang === base || vLang.startsWith(`${base}-`);
  });
  if (partial.length > 0) {
    return partial.find((v) => v.localService) || partial[0];
  }

  return null;
}

/** Return a fallback notice when voices are loaded but none matches the target language. */
export function getVoiceFallbackMessage(voices, lang = 'en-IN') {
  if (!Array.isArray(voices) || voices.length === 0 || !lang) return null;
  if (selectVoice(voices, lang)) return null;
  return `No dedicated voice found for ${lang}; falling back to the browser default voice.`;
}

/** React hook for text-to-speech playback with pause, resume, repeat, stop, and interrupt. */
export default function useSpeechSynthesis({ lang = 'en-IN', enabled = true } = {}) {
  const supported = getSpeechSynthesis() !== null;
  const [speaking, setSpeaking] = useState(false);
  const [paused, setPaused] = useState(false);
  const [voices, setVoices] = useState([]);
  const [hasSpoken, setHasSpoken] = useState(false);
  const [error, setError] = useState(supported ? null : UNSUPPORTED_MESSAGE);
  const [warning, setWarning] = useState(null);

  const sessionIdRef = useRef(0);
  const lastSpokenRef = useRef({ text: '', lang });
  const voicesRef = useRef(voices);
  voicesRef.current = voices;

  useEffect(() => {
    if (!enabled) return undefined;
    return subscribeVoices(setVoices);
  }, [enabled]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    stopServerAudio();
    const synth = getSpeechSynthesis();
    if (synth) {
      try {
        synth.cancel();
      } catch {
        // Ignore cancel errors if browser state already cleared.
      }
    }
    setSpeaking(false);
    setPaused(false);
  }, []);

  const speak = useCallback(
    (rawText, overrideLang) => {
      const synth = getSpeechSynthesis();
      if (!synth) {
        setError(UNSUPPORTED_MESSAGE);
        return false;
      }

      const targetLang = overrideLang || lang;
      const plain = stripMarkdown(rawText);
      if (!plain) return false;

      const chunks = chunkText(plain);
      if (chunks.length === 0) return false;

      sessionIdRef.current += 1;
      const activeSession = sessionIdRef.current;

      try {
        synth.cancel();
      } catch {
        // Ignore cancel errors before starting fresh utterance.
      }

      lastSpokenRef.current = { text: rawText, lang: targetLang };
      setHasSpoken(true);
      setError(null);
      setSpeaking(true);
      setPaused(false);

      const startBrowserVoice = () => {
      const availableVoices = voicesRef.current.length > 0
        ? voicesRef.current
        : (synth.getVoices ? synth.getVoices() : []);
      const voice = selectVoice(availableVoices, targetLang);
      setWarning(getVoiceFallbackMessage(availableVoices, targetLang));

      const speakChunk = (index) => {
        if (sessionIdRef.current !== activeSession) return;
        if (index >= chunks.length) {
          setSpeaking(false);
          setPaused(false);
          return;
        }

        const utterance = new window.SpeechSynthesisUtterance(chunks[index]);
        utterance.lang = targetLang;
        if (voice) utterance.voice = voice;

        utterance.onend = () => {
          if (sessionIdRef.current !== activeSession) return;
          speakChunk(index + 1);
        };

        utterance.onerror = (event) => {
          if (sessionIdRef.current !== activeSession) return;
          if (event?.error !== 'canceled' && event?.error !== 'interrupted') {
            setError('Could not play audio for this answer.');
          }
          setSpeaking(false);
          setPaused(false);
        };

        synth.speak(utterance);
      };

      speakChunk(0);
      };

      // Natural voice first (backend / ElevenLabs); the browser voice is the fallback when it is off, blocked or fails.
      if (!serverSpeechDisabled()) {
        setWarning(null);
        playServerSpeech(clipForServer(plain), () => sessionIdRef.current === activeSession).then((result) => {
          if (sessionIdRef.current !== activeSession) return;
          if (result === 'failed') {
            startBrowserVoice();
            const notice = serverSpeechNotice();
            if (notice) setWarning(notice);
          }
          else {
            setSpeaking(false); // ended, or stopped by another answer or the interrupt button
            setPaused(false);
          }
        });
        return true;
      }
      startBrowserVoice();
      const notice = serverSpeechNotice();
      if (notice) setWarning(notice);
      return true;
    },
    [lang]
  );

  const pause = useCallback(() => {
    const synth = getSpeechSynthesis();
    if (!speaking || paused) return;
    if (isServerAudioActive()) pauseServerAudio();
    else if (synth) synth.pause();
    else return;
    setPaused(true);
  }, [paused, speaking]);

  const resume = useCallback(() => {
    const synth = getSpeechSynthesis();
    if (!paused) return;
    if (isServerAudioActive()) resumeServerAudio();
    else if (synth) synth.resume();
    else return;
    setPaused(false);
  }, [paused]);

  const repeat = useCallback(
    (fallbackText) => {
      const targetText = lastSpokenRef.current.text || fallbackText;
      if (!targetText) return false;
      return speak(targetText, lastSpokenRef.current.lang || lang);
    },
    [lang, speak]
  );

  useEffect(() => (enabled ? stop : undefined), [enabled, stop]);

  return {
    supported,
    speaking,
    paused,
    voices,
    hasSpoken,
    error,
    warning,
    speak,
    pause,
    resume,
    repeat,
    stop,
    cancel: stop,
  };
}
