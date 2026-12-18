// OWNER: Frontend UI (language slot: Voice). Header with brand, active doc badge, incognito toggle, and language slot.
import LanguageSelector from './LanguageSelector.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function Header({
  activeDoc,
  incognito,
  onToggleIncognito,
  onToggleSidebar,
  sidebarExpanded = true,
  historyCount = 0,
  language,
  onLanguageChange,
  theme = 'system',
  onThemeChange,
}) {
  return (
    <header className={`app-header ${incognito ? 'is-incognito' : ''}`}>
      <div className="header-left">
        <button
          type="button"
          className="icon-btn mobile-menu-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle chat history sidebar"
          aria-expanded={sidebarExpanded}
          title="Chat history"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          {!incognito && historyCount > 0 && (
            <span className="menu-count-badge">{historyCount}</span>
          )}
        </button>

        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" /></svg>
          </span>
          <div>
            <h1 className="brand-title">DocuMind</h1>
            <p className="brand-subtitle">AI Document Assistant</p>
          </div>
        </div>
      </div>

      <div className="header-right">
        {activeDoc && (
          <span className="header-doc-pill" title={activeDoc.fileName}>
            <span className="dot" aria-hidden="true" />
            <span className="header-doc-name">{activeDoc.fileName}</span>
          </span>
        )}

        <div className="language-selector-slot" data-slot="language-selector">
          <LanguageSelector
            language={language}
            lang={language}
            onChange={onLanguageChange}
          />
        </div>

        <ThemeToggle theme={theme} onChange={onThemeChange} />

        <button
          type="button"
          className={`incognito-toggle ${incognito ? 'active' : ''}`}
          onClick={onToggleIncognito}
          aria-pressed={incognito}
          aria-label={incognito ? 'Disable incognito mode' : 'Enable incognito mode'}
          title={
            incognito
              ? 'Incognito mode is ON (chats are not saved)'
              : 'Turn on incognito mode'
          }
        >
          <span className="incognito-dot" aria-hidden="true" />
          <span>{incognito ? 'Incognito ON' : 'Incognito'}</span>
        </button>
      </div>
    </header>
  );
}
