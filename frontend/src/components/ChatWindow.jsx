// OWNER: Frontend UI. Chat window with quick actions, message bubbles, loading indicator, and auto-scroll.
import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';
import { useSlow } from '../hooks/useSlow.js';

export { QUICK_ACTIONS } from './QuickActions.jsx';

export default function ChatWindow({
  activeDoc,
  messages,
  isAsking,
  askError,
  docExpired,
  incognito,
  language,
  autoPlayMessageId,
  onDismissError,
  onRequestUpload,
  onUploadSample,
  isUploading = false,
}) {
  const bottomRef = useRef(null);
  const slow = useSlow(isAsking);

  useEffect(() => {
    if (messages.length === 0 && !isAsking) return; // keep the welcome screen at the top
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isAsking]);

  const latestAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return i;
    }
    return -1;
  })();

  return (
    <section className="chat-window" aria-label="Conversation">
      {incognito && (
        <div className="incognito-banner" role="status">
          <span>Incognito mode is ON — messages in this session are private and will not be saved.</span>
        </div>
      )}

      <div className="messages-scroll">
        {!activeDoc ? (
          <div className="empty-state hero">
            <div className="voice-orb" aria-hidden="true">
              <span className="ring r1" />
              <span className="ring r2" />
              <span className="ring r3" />
              <span className="core">
                <i /><i /><i /><i /><i /><i /><i />
              </span>
            </div>
            <h2>Ask anything about <span className="grad">your document</span></h2>
            <p className="muted-text">
              Attach a PDF or TXT with the + button or pick a sample below, then ask by typing or speaking. Answers come only from your document and can be read aloud in English, Hindi, Telugu or Urdu.
            </p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <h2>Document ready: {activeDoc.fileName}</h2>
            <p className="muted-text">
              Type or speak a question below, or pick one of the quick actions to get started.
            </p>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((message, index) => (
              <MessageBubble
                key={message.id}
                message={message}
                language={language}
                autoPlay={message.id === autoPlayMessageId}
                isLatestAssistant={index === latestAssistantIndex}
              />
            ))}
          </div>
        )}

        {isAsking && (
          <div className="message-row is-assistant" role="status" aria-live="polite">
            <div className="message-bubble is-assistant is-typing">
              <span className="message-role">DocuMind</span>
              <div className="typing-indicator">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-text">{slow ? 'Waking up the server, this can take up to a minute the first time...' : 'Analyzing document...'}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {docExpired && (
        <div className="alert-banner is-warning" role="alert">
          <span>
            This document expired on the server (or the server restarted). Please re-upload the file to continue asking questions.
          </span>
          <button
            type="button"
            className="secondary-btn small-btn"
            onClick={onRequestUpload}
          >
            Re-upload file
          </button>
        </div>
      )}

      {askError && !docExpired && (
        <div className="alert-banner is-error" role="alert">
          <span>{askError}</span>
          <button
            type="button"
            className="alert-dismiss"
            onClick={onDismissError}
            aria-label="Dismiss chat error"
          >
            ✕
          </button>
        </div>
      )}
    </section>
  );
}
