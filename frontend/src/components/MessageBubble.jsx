// OWNER: Frontend UI (voice controls slot: Voice). Renders one user or assistant message bubble.
import { Fragment } from 'react';
import { parseAnswerBlocks, splitInlineBold, splitQuestionAnswer } from '../utils/formatAnswer.js';
import VoiceControls from './VoiceControls.jsx';

function FormattedText({ text }) {
  const parts = splitInlineBold(text);
  return parts.map((part, idx) =>
    part.bold ? <strong key={idx}>{part.text}</strong> : <Fragment key={idx}>{part.text}</Fragment>
  );
}

// Quiz lines keep the question visible and put the answer behind a native, keyboard-friendly reveal.
function QuizOrText({ line }) {
  const qa = splitQuestionAnswer(line);
  if (!qa) return <FormattedText text={line} />;
  return (
    <>
      <FormattedText text={qa.question} />
      <details className="qa-answer">
        <summary>Show answer</summary>
        <FormattedText text={qa.answer} />
      </details>
    </>
  );
}

function AssistantContent({ text }) {
  const blocks = parseAnswerBlocks(text);
  if (blocks.length === 0) {
    return <p className="bubble-paragraph">{text}</p>;
  }

  return (
    <div className="assistant-formatted">
      {blocks.map((block, index) => {
        if (block.type === 'ul') {
          return (
            <ul key={index} className="bubble-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <FormattedText text={item} />
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={index} className="bubble-list">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  <FormattedText text={item} />
                </li>
              ))}
            </ol>
          );
        }

        return (
          <div key={index} className="bubble-paragraph">
            {block.lines.map((line, lineIdx) => (
              <Fragment key={lineIdx}>
                {lineIdx > 0 && <br />}
                <QuizOrText line={line} />
              </Fragment>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function formatMessageTime(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ message, language, autoPlay = false, isLatestAssistant = false }) {
  const isUser = message.role === 'user';

  return (
    <article
      className={`message-row ${isUser ? 'is-user' : 'is-assistant'}`}
      aria-label={isUser ? 'Your question' : 'Assistant answer'}
    >
      <div className={`message-bubble ${isUser ? 'is-user' : 'is-assistant'}`}>
        <div className="message-header">
          <span className="message-role">{isUser ? 'You' : 'DocuMind'}</span>
          <div className="message-meta">
            {message.truncated && (
              <span
                className="truncated-badge"
                title="Document exceeded the prompt length limit and was truncated."
              >
                Truncated doc
              </span>
            )}
            {message.timestamp && (
              <span className="message-time">{formatMessageTime(message.timestamp)}</span>
            )}
          </div>
        </div>

        <div className="message-body">
          {isUser ? (
            <p className="user-text">{message.text}</p>
          ) : (
            <AssistantContent text={message.text} />
          )}
        </div>

        {!isUser && message.sources?.length > 0 && (
          <div className="sources">
            <span className="sources-label">From the document</span>
            {message.sources.map((q, i) => (
              <blockquote key={i} className="source-quote">{q}</blockquote>
            ))}
          </div>
        )}

        {!isUser && (
          <div
            className="voice-controls-slot"
            data-slot="voice-controls"
            data-latest-answer={isLatestAssistant ? 'true' : 'false'}
          >
            <VoiceControls
              text={message.text}
              autoPlay={autoPlay}
              language={message.language || language}
              lang={message.language || language}
              isLatest={isLatestAssistant}
            />
          </div>
        )}
      </div>
    </article>
  );
}
