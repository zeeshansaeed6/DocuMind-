// Generates fixtures/resume.pdf (a minimal one-page PDF) from fixtures/resume.txt. Run: node test/mkpdf.cjs
const fs = require('fs');
const esc = (s) => s.replace(/[\\()]/g, '\\$&');
const lines = fs.readFileSync(__dirname + '/fixtures/resume.txt', 'utf8').split('\n');
const stream = 'BT /F1 11 Tf 50 780 Td 14 TL\n' + lines.map((l) => `(${esc(l)}) Tj T*`).join('\n') + '\nET';
const objs = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
  `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
];
let out = '%PDF-1.4\n';
const offsets = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
const xref = out.length;
out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offsets.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('');
out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
fs.writeFileSync(__dirname + '/fixtures/resume.pdf', out);
