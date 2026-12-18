// OWNER: Frontend UI. Client-side validation matching backend /upload limits.
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.txt'];
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'text/plain']);

/** Validate that a selected or dropped file is a non-empty PDF or TXT within 10 MB. */
export function validateUploadFile(file) {
  if (!file || typeof file.name !== 'string') {
    return 'Please choose a PDF or TXT file.';
  }

  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExt) {
    return 'Only PDF or TXT files allowed.';
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Only PDF or TXT files allowed.';
  }

  if (typeof file.size === 'number') {
    if (file.size === 0) {
      return 'The selected file is empty.';
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      return 'File too large (max 10 MB).';
    }
  }

  return null;
}

/** Format character count for display (e.g., 5,421 chars). */
export function formatCharCount(count) {
  if (typeof count !== 'number' || Number.isNaN(count)) return '';
  return `${count.toLocaleString()} chars`;
}
