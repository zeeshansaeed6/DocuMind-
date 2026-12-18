// OWNER: Frontend UI. Chat window with quick actions, message bubbles, loading indicator, and auto-scroll.
import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export const QUICK_ACTIONS = [
  { id: 'summarize', label: 'Summarize', prompt: 'Summarize this document clearly.' },
  { id: 'key-points', label: 'Key points', prompt: 'Extract the key points from this document.' },
  {
    id: 'explain',
    label: 'Explain simply',
    prompt: 'Explain the main ideas of this document in simple words, as if to a beginner.',
  },
  {
    id: 'quiz',
    label: 'Quiz me',
    prompt: 'Ask me 5 short quiz questions based on this document, each followed by its answer.',
  },
  {
    id: 'flashcards',
    label: 'Flashcards',
    prompt: 'Make flashcards from this document. Give 6 cards, each as a term or question and its answer.',
  },
  {
    id: 'action-items',
    label: 'Action items & deadlines',
    prompt: 'List all action items, tasks, and deadlines mentioned in this document.',
  },
  {
    id: 'roles',
    label: 'Roles & responsibilities',
    prompt: 'Explain the roles and responsibilities described in this document.',
  },
  {
    id: 'interview',
    label: 'Interview questions',
    prompt: 'Generate likely interview questions based on this document.',
  },
  {
    id: 'insights',
    label: 'Full insights',
    prompt: 'Show the full document insights.',
    insights: true, // uses POST /insights instead of /ask
  },
];

export default function ChatWindow({
  activeDoc,
  messages,
  isAsking,
  askError,
  docExpired,
  incognito,
  language,
  autoPlayMessageId,
  onQuickAction,
  onDismissError,
  onRequestUpload,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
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
          <span aria-hidden="true">🕶</span>
          <span>Incognito mode is ON — messages in this session are private and will not be saved.</span>
        </div>
      )}

      {activeDoc && (
        <div className="quick-actions-bar" aria-label="Quick actions">
          <span className="quick-actions-label">Quick actions:</span>
          <div className="quick-actions-list">
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                className="quick-action-btn"
                disabled={isAsking || docExpired}
                onClick={() => onQuickAction(action.prompt, { insights: Boolean(action.insights) })}
              >
                {action.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="messages-scroll">
        {!activeDoc ? (
          <div className="empty-state">
            <h2>Ask questions about any document</h2>
            <p className="muted-text">
              Upload a PDF or TXT file above, then ask by typing or speaking. Answers come only from your document and can be read aloud in English, Hindi, Telugu or Urdu.
            </p>
            <div className="use-case-grid">
              <div className="use-case-card">
                <strong>Study notes and textbooks</strong>
                <span>Summaries, simple explanations, quizzes and flashcards.</span>
              </div>
              <div className="use-case-card">
                <strong>Research papers and reports</strong>
                <span>Key findings, methods, definitions and a quick overview.</span>
              </div>
              <div className="use-case-card">
                <strong>Meeting notes and chats</strong>
                <span>Decisions, owners, action items, deadlines and pending replies.</span>
              </div>
              <div className="use-case-card">
                <strong>Resumes and job descriptions</strong>
                <span>Likely interview questions and skills to prepare.</span>
              </div>
            </div>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-state">
            <h2>Document ready: {activeDoc.fileName}</h2>
            <p className="muted-text">
              Type or speak a question below, or pick one of the quick actions above to get started.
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
                <span className="typing-text">Analyzing document...</span>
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
