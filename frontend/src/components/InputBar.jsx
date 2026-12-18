// OWNER: Frontend UI (mic button slot: Voice). Text area input (Enter to send, Shift+Enter newline) + MicButton slot.
import { useEffect, useRef, useState } from 'react';
import MicButton from './MicButton.jsx';

const MAX_QUESTION_CHARS = 2000;

export default function InputBar({
  hasDocument,
  isAsking,
  docExpired = false,
  language = 'en-IN',
  onSend,
  onInterrupt,
  onAttach,
  isUploading = false,
}) {
  const [question, setQuestion] = useState('');
  const textareaRef = useRef(null);
  const draftBeforeMicRef = useRef('');

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [question]);

  const trimmed = question.trim();
  const canSend = hasDocument && !docExpired && !isAsking && trimmed.length > 0;

  const submitQuestion = () => {
    if (!canSend) return;
    onSend(trimmed);
    setQuestion('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submitQuestion();
    }
  };

  const handleMicStart = () => {
    onInterrupt?.(); // stop any spoken answer so the mic does not hear it
    draftBeforeMicRef.current = question.trim();
  };

  const handleMicTranscript = (combined) => {
    const prefix = draftBeforeMicRef.current;
    const nextValue = [prefix, combined].filter(Boolean).join(' ').slice(0, MAX_QUESTION_CHARS);
    setQuestion(nextValue);
  };

  const handleMicEnd = (finalCombined) => {
    const prefix = draftBeforeMicRef.current;
    const nextValue = [prefix, finalCombined].filter(Boolean).join(' ').slice(0, MAX_QUESTION_CHARS);
    setQuestion(nextValue);
    textareaRef.current?.focus();
  };

  return (
    <form
      className="input-bar"
      onSubmit={(e) => {
        e.preventDefault();
        submitQuestion();
      }}
    >
      <div className="input-row">
        <button
          type="button"
          className="attach-btn"
          onClick={onAttach}
          disabled={isUploading || isAsking}
          aria-label="Attach a PDF or TXT file"
          title="Attach a PDF or TXT file (max 10 MB)"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <textarea
          ref={textareaRef}
          rows={1}
          value={question}
          maxLength={MAX_QUESTION_CHARS}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={!hasDocument || docExpired}
          placeholder={
            !hasDocument
              ? 'Upload a document to start asking'
              : docExpired
                ? 'Re-upload the document to continue'
                : 'Ask about your document, or press the mic'
          }
          aria-label="Question input"
          title="Enter to send, Shift+Enter for a new line"
          className="question-textarea"
        />

        <div className="input-actions">
          {/* MIC BUTTON SLOT (Voice owner): MicButton wired with live transcript */}
          <div className="mic-button-slot" data-slot="mic-button">
            <MicButton
              lang={language}
              disabled={!hasDocument || docExpired || isAsking}
              onStart={handleMicStart}
              onTranscript={handleMicTranscript}
              onSpeechEnd={handleMicEnd}
            />
          </div>

          <button
            type="submit"
            className="send-btn"
            disabled={!canSend}
            aria-label="Send question"
          >
            <span className={'send-ico' + (isAsking ? ' is-busy' : '')} aria-hidden="true">
              <svg className="ico-arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <i className="ico-spin" />
            </span>
            {isAsking ? 'Sending...' : 'Send'}
          </button>
        </div>
      </div>

      {question.length > 1600 && (
        <div className="input-counter">
          {question.length} / {MAX_QUESTION_CHARS}
        </div>
      )}
    </form>
  );
}
