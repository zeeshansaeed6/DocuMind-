// OWNER: Frontend UI. File picker + drag-and-drop upload panel for PDF/TXT files.
import { useEffect, useRef, useState } from 'react';
import { useSlow } from '../hooks/useSlow.js';
import { formatCharCount, validateUploadFile } from '../utils/fileValidation.js';

export default function UploadPanel({
  activeDoc,
  isUploading,
  uploadError,
  onUpload,
  onClearError,
  fileInputRef: externalInputRef,
}) {
  const slow = useSlow(isUploading);
  const internalRef = useRef(null);
  const inputRef = externalInputRef || internalRef;
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFileName, setPendingFileName] = useState('');
  const [localError, setLocalError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const displayError = localError || uploadError;

  const processFileRef = useRef(() => {});
  const processFile = async (file) => {
    if (!file || isUploading) return;
    setLocalError('');
    onClearError?.();

    const validationError = validateUploadFile(file);
    if (validationError) {
      setLocalError(validationError);
      return;
    }

    setPendingFileName(file.name);
    setShowPreview(false);
    await onUpload(file);
    setPendingFileName('');
  };

  processFileRef.current = processFile;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) processFile(file);
  };

  // Drop a file anywhere on the page. The "+" button in the input bar opens the picker.
  useEffect(() => {
    let depth = 0;
    const hasFiles = (e) => Array.from(e.dataTransfer?.types || []).includes('Files');
    const onEnter = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth += 1;
      if (!isUploading) setIsDragging(true);
    };
    const onOver = (e) => {
      if (hasFiles(e)) e.preventDefault();
    };
    const onLeave = (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setIsDragging(false);
    };
    const onDrop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setIsDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) processFileRef.current(file);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragover', onOver);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [isUploading]);

  return (
    <section className="upload-panel" aria-label="Document upload">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.txt,application/pdf,text/plain"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose PDF or TXT file"
        disabled={isUploading}
      />

      {isDragging && (
        <div className="drop-overlay" role="status">
          <strong>Drop your PDF or TXT file</strong>
          <span>Max 10 MB</span>
        </div>
      )}

      {isUploading ? (
        <div className="upload-loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <div>
            <strong>Uploading {pendingFileName || 'document'}...</strong>
            <p className="muted-text">{slow ? 'Waking up the server or reading a scanned file. This can take up to a minute.' : 'Extracting readable text'}</p>
          </div>
        </div>
      ) : activeDoc ? (
        <div className="active-doc-card">
          <div className="active-doc-main">
            <div className="active-doc-info">
              <span className="doc-badge" aria-hidden="true">DOC</span>
              <div className="active-doc-meta">
                <div className="active-doc-title-row">
                  <strong className="active-doc-name">{activeDoc.fileName}</strong>
                  <span className="status-pill">
                    {!activeDoc.fromHistory && (
                      <svg className="tick" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    )}
                    {activeDoc.fromHistory ? 'Saved chat' : 'Ready'}
                  </span>
                </div>
                <p className="muted-text">
                  {activeDoc.charCount ? `${formatCharCount(activeDoc.charCount)} extracted` : 'Document loaded'}
                </p>
              </div>
            </div>
            <div className="active-doc-actions">
              {activeDoc.preview && (
                <button
                  type="button"
                  className="secondary-btn small-btn"
                  onClick={() => setShowPreview((prev) => !prev)}
                  aria-expanded={showPreview}
                >
                  {showPreview ? 'Hide preview' : 'Preview'}
                </button>
              )}
              <button
                type="button"
                className="secondary-btn small-btn"
                onClick={() => inputRef.current?.click()}
              >
                Replace
              </button>
            </div>
          </div>
          {showPreview && activeDoc.preview && (
            <pre className="doc-preview">{activeDoc.preview}</pre>
          )}
        </div>
      ) : null}

      {displayError && (
        <div className="alert-banner is-error" role="alert">
          <span>{displayError}</span>
          <button
            type="button"
            className="alert-dismiss"
            onClick={() => {
              setLocalError('');
              onClearError?.();
            }}
            aria-label="Dismiss upload error"
          >
            ✕
          </button>
        </div>
      )}
    </section>
  );
}
