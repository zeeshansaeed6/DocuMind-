// OWNER: Frontend UI. One-click sample documents so anyone can try the app before uploading their own file.
const ICONS = {
  'study-notes.txt': <path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5zM8 7h6M8 11h6" />,
  'meeting-notes.txt': <path d="M4 6h16M4 12h10M4 18h7M17 14l2 2 3-4" />,
  'resume.txt': <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21a7 7 0 0 1 14 0" />,
  own: <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />,
};
const Icon = ({ name }) => (
  <span className="uc-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONS[name]}</svg>
  </span>
);

const SAMPLES = [
  { file: 'study-notes.txt', title: 'Study notes', hint: 'Photosynthesis. Try Quiz me or Flashcards.' },
  { file: 'meeting-notes.txt', title: 'Meeting notes', hint: 'Decisions, owners and deadlines.' },
  { file: 'resume.txt', title: 'A resume', hint: 'Likely interview questions.' },
];

export default function SampleDocs({ onPick, onBrowse, disabled = false }) {
  const pick = async (file) => {
    const res = await fetch(`/samples/${file}`);
    const blob = await res.blob();
    onPick(new File([blob], file, { type: 'text/plain' }));
  };

  return (
    <div className="use-case-grid" role="list" aria-label="Try a sample document">
      {SAMPLES.map((s) => (
        <button key={s.file} type="button" role="listitem" className="use-case-card" data-kind={s.file.split(".")[0]} disabled={disabled} onClick={() => pick(s.file)}>
          <Icon name={s.file} />
          <strong>{s.title}</strong>
          <span>{s.hint}</span>
          <em className="use-case-cta">Try this sample</em>
        </button>
      ))}
      <button type="button" role="listitem" className="use-case-card is-own" data-kind="own" disabled={disabled} onClick={onBrowse}>
        <Icon name="own" />
        <strong>Your own file</strong>
        <span>Notes, papers, chats, reports. Any PDF or TXT.</span>
        <em className="use-case-cta">Choose a file</em>
      </button>
    </div>
  );
}
