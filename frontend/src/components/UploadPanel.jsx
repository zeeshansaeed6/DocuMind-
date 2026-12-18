// OWNER: Frontend UI. File picker + drag-and-drop upload panel for PDF/TXT files.
import { useRef, useState } from 'react';
import { formatCharCount, validateUploadFile } from '../utils/fileValidation.js';

export default function UploadPanel({
  activeDoc,
  isUploading,
  uploadError,
  onUpload,
  onClearError,
  fileInputRef: externalInputRef,
}) {
  const internalRef = useRef(null);
  const inputRef = externalInputRef || internalRef;
  const [isDragging, setIsDragging] = useState(false);
  const [pendingFileName, setPendingFileName] = useState('');
  const [localError, setLocalError] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  const displayError = localError || uploadError;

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

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) processFile(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const openPicker = () => {
    if (isUploading) return;
    inputRef.current?.click();
  };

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

      {isUploading ? (
        <div className="upload-loading" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <div>
            <strong>Uploading {pendingFileName || 'document'}...</strong>
            <p className="muted-text">Extracting readable text</p>
          </div>
        </div>
      ) : activeDoc ? (
        <div
          className={`active-doc-card ${isDragging ? 'is-dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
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
                  {' · '}Drop a new file to replace
                </p>
              </div>
            </div>

            <div className="active-doc-actions">
              {activeDoc.preview && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowPreview((prev) => !prev)}
                  aria-expanded={showPreview}
                >
                  {showPreview ? 'Hide preview' : 'Preview'}
                </button>
              )}
              <button
                type="button"
                className="secondary-btn"
                onClick={openPicker}
              >
                Replace document
              </button>
            </div>
          </div>

          {showPreview && activeDoc.preview && (
            <pre className="doc-preview">{activeDoc.preview}</pre>
          )}
        </div>
      ) : (
        <div
          className={`dropzone ${isDragging ? 'is-dragging' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openPicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openPicker();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Upload PDF or TXT document by clicking or dragging and dropping"
        >
          <div className="dropzone-content">
            <span className="dropzone-icon" aria-hidden="true">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4m0 0l-4 4m4-4l4 4" />
                <path d="M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3" />
              </svg>
            </span>
            <div>
              <strong>Drag &amp; drop your PDF or TXT file here</strong>
              <p className="muted-text">
                or <span className="link-text">browse from your device</span> · Max 10 MB
              </p>
            </div>
          </div>
        </div>
      )}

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
