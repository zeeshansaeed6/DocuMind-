// OWNER: Backend & AI. Validates file content and returns clean text (line breaks preserved).
const pdfParse = require('pdf-parse/lib/pdf-parse.js'); // package root runs a debug file read
const { httpError } = require('../utils/http');
const { ocrPdf } = require('./llm');

const NO_TEXT = 'No readable text found in file';
const BAD_TYPE = 'Only PDF or TXT files allowed';

function normalize(text) {
  return text
    .replace(/^\uFEFF/, '')
    .replace(/\0/g, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function readPdf(buffer) {
  if (buffer.subarray(0, 5).toString('latin1') !== '%PDF-') throw httpError(400, BAD_TYPE);
  try {
    // Uint8Array copy: pdf.js misreads Node pooled buffer slices (nonzero byteOffset)
    return (await pdfParse(new Uint8Array(buffer))).text;
  } catch {
    throw httpError(422, NO_TEXT); // corrupt or encrypted PDF
  }
}

function readTxt(buffer) {
  if (buffer.includes(0)) throw httpError(400, BAD_TYPE); // binary file renamed to .txt
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    throw httpError(400, BAD_TYPE);
  }
}

async function extractText(buffer, kind) {
  let text = normalize(kind === 'pdf' ? await readPdf(buffer) : readTxt(buffer));
  if (!text && kind === 'pdf') text = normalize(await ocrPdf(buffer)); // scanned PDF: no text layer
  if (!text) throw httpError(422, NO_TEXT);
  return text;
}

module.exports = { extractText };
