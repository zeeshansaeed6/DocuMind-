// OWNER: Frontend UI. Sidebar/drawer listing LocalStorage chat history; hidden in incognito mode.

function formatTimestamp(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function HistorySidebar({
  sessions,
  activeSessionId,
  incognito,
  isOpen,
  collapsed = false,
  onClose,
  onSelectSession,
  onDeleteSession,
  onNewChat,
}) {
  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`history-sidebar ${isOpen ? 'is-open' : ''} ${collapsed ? 'is-collapsed' : ''} ${incognito ? 'is-incognito' : ''}`}
        aria-hidden={collapsed && !isOpen ? 'true' : undefined}
        inert={collapsed && !isOpen ? '' : undefined}
        aria-label="Chat history"
      >
        <div className="sidebar-header">
          <h2>{incognito ? 'Private Session' : 'Chat History'}</h2>
          <div className="sidebar-header-actions">
            <button
              type="button"
              className="secondary-btn small-btn"
              onClick={onNewChat}
              title="Start a new chat"
            >
              + New
            </button>
            <button
              type="button"
              className="icon-btn mobile-close-btn"
              onClick={onClose}
              aria-label="Close history sidebar"
            >
              ✕
            </button>
          </div>
        </div>

        {incognito ? (
          <div className="sidebar-incognito-notice" role="status">
            <strong>Incognito mode is active</strong>
            <p>
              Conversations in this session are not saved to LocalStorage, and saved history is hidden while incognito is enabled.
            </p>
          </div>
        ) : sessions.length === 0 ? (
          <div className="sidebar-empty">
            <p>No saved conversations yet.</p>
            <p className="muted-text">
              Upload a document and ask a question to save a chat here.
            </p>
          </div>
        ) : (
          <ul className="history-list">
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const messageCount = session.messages?.length || 0;
              return (
                <li key={session.id} className={`history-item ${isActive ? 'is-active' : ''}`}>
                  <button
                    type="button"
                    className="history-open-btn"
                    onClick={() => onSelectSession(session)}
                    aria-current={isActive ? 'true' : undefined}
                  >
                    <span className="history-doc-name">{session.fileName}</span>
                    <span className="history-meta">
                      {messageCount} {messageCount === 1 ? 'message' : 'messages'}
                      {session.updatedAt ? ` · ${formatTimestamp(session.updatedAt)}` : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="history-delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    aria-label={`Delete chat for ${session.fileName}`}
                    title="Delete conversation"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" /></svg>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </>
  );
}
