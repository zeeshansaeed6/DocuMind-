// OWNER: Frontend UI. System / Light / Dark switch.
const OPTIONS = [
  { id: 'system', label: 'System', path: 'M4 5h16v10H4zM9 19h6M12 15v4' },
  { id: 'light', label: 'Light', path: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4' },
  { id: 'dark', label: 'Dark', path: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' },
];

export default function ThemeToggle({ theme, onChange }) {
  return (
    <div className="theme-toggle" role="group" aria-label="Colour theme">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          type="button"
          className={theme === o.id ? 'is-on' : ''}
          aria-pressed={theme === o.id}
          aria-label={`${o.label} theme`}
          title={`${o.label} theme`}
          onClick={() => onChange(o.id)}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={o.path} /></svg>
        </button>
      ))}
    </div>
  );
}
