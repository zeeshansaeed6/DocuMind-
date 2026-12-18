// OWNER: Frontend UI. One-click sample documents so anyone can try the app before uploading their own file.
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
        <button key={s.file} type="button" role="listitem" className="use-case-card" disabled={disabled} onClick={() => pick(s.file)}>
          <strong>{s.title}</strong>
          <span>{s.hint}</span>
          <em className="use-case-cta">Try this sample</em>
        </button>
      ))}
      <button type="button" role="listitem" className="use-case-card is-own" disabled={disabled} onClick={onBrowse}>
        <strong>Your own file</strong>
        <span>Notes, papers, chats, reports. Any PDF or TXT.</span>
        <em className="use-case-cta">Choose a file</em>
      </button>
    </div>
  );
}
