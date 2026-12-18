import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_FILE_SIZE_BYTES, formatCharCount, validateUploadFile } from '../src/utils/fileValidation.js';

test('validateUploadFile accepts valid PDF and TXT files within size limit', () => {
  assert.equal(validateUploadFile({ name: 'resume.pdf', type: 'application/pdf', size: 1024 }), null);
  assert.equal(validateUploadFile({ name: 'notes.TXT', type: 'text/plain', size: 256 }), null);
  assert.equal(validateUploadFile({ name: 'chat.txt', type: '', size: 100 }), null);
});

test('validateUploadFile rejects unsupported extensions, MIME types, empty, and oversized files', () => {
  assert.match(validateUploadFile(null), /choose a pdf or txt/i);
  assert.match(validateUploadFile({ name: 'image.png', type: 'image/png', size: 500 }), /only pdf or txt/i);
  assert.match(
    validateUploadFile({ name: 'fake.pdf', type: 'text/html', size: 500 }),
    /only pdf or txt/i
  );
  assert.match(validateUploadFile({ name: 'empty.txt', type: 'text/plain', size: 0 }), /empty/i);
  assert.match(
    validateUploadFile({ name: 'big.pdf', type: 'application/pdf', size: MAX_FILE_SIZE_BYTES + 1 }),
    /10 mb/i
  );
});

test('formatCharCount formats numbers readably', () => {
  assert.match(formatCharCount(5421), /5,421 chars|5421 chars/);
  assert.equal(formatCharCount(undefined), '');
});
