// OWNER: Frontend UI. Quick-action prompts, shown in the document rail once a document is loaded.
import { useState } from 'react';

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

// Hick's law: show the few most-used actions and expand the rest in the same row.
const PRIMARY_ACTIONS = ['summarize', 'key-points', 'explain', 'quiz', 'insights'];

export default function QuickActions({ isAsking, docExpired, onQuickAction }) {
  const [showAllActions, setShowAllActions] = useState(false);
  const visibleActions = showAllActions ? QUICK_ACTIONS : QUICK_ACTIONS.filter((a) => PRIMARY_ACTIONS.includes(a.id));

  return (
    <div className="quick-actions-bar" aria-label="Quick actions">
      <span className="quick-actions-label">Quick actions</span>
      <div className="quick-actions-list">
        {visibleActions.map((action) => (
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
        <button
          type="button"
          className="quick-action-btn more-btn"
          aria-expanded={showAllActions}
          onClick={() => setShowAllActions((v) => !v)}
        >
          {showAllActions ? 'Less' : 'More'}
        </button>
      </div>
    </div>
  );
}
