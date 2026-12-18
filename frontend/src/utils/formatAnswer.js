// OWNER: Frontend UI. Parse assistant answers into structured blocks for readable rendering.

const BULLET_RE = /^\s*(?:[-*•])\s+(.*)$/;
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.*)$/;

/** Parse plain/markdown-light assistant text into paragraph and list blocks. */
export function parseAnswerBlocks(text) {
  if (typeof text !== 'string' || !text.trim()) return [];

  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let paragraphLines = [];
  let listBlock = null;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraphLines });
      paragraphLines = [];
    }
  };

  const flushList = () => {
    if (listBlock) {
      blocks.push(listBlock);
      listBlock = null;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const bulletMatch = rawLine.match(BULLET_RE);
    if (bulletMatch) {
      flushParagraph();
      if (!listBlock || listBlock.type !== 'ul') {
        flushList();
        listBlock = { type: 'ul', items: [] };
      }
      listBlock.items.push(bulletMatch[1]);
      continue;
    }

    const orderedMatch = rawLine.match(ORDERED_RE);
    if (orderedMatch) {
      flushParagraph();
      if (!listBlock || listBlock.type !== 'ol') {
        flushList();
        listBlock = { type: 'ol', items: [] };
      }
      listBlock.items.push(orderedMatch[2]);
      continue;
    }

    flushList();
    paragraphLines.push(rawLine);
  }

  flushParagraph();
  flushList();
  return blocks;
}

/** Split a line into plain and **bold** spans safely without HTML injection. */
export function splitInlineBold(line) {
  if (typeof line !== 'string') return [{ text: '', bold: false }];
  const parts = [];
  const regex = /\*\*(.+?)\*\*/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ text: line.slice(lastIndex, match.index), bold: false });
    }
    parts.push({ text: match[1], bold: true });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push({ text: line.slice(lastIndex), bold: false });
  }

  return parts.length > 0 ? parts : [{ text: line, bold: false }];
}

const QA_RE = /^(.+?)\s+(?:Answer|उत्तर|సమాధానం|جواب)\s*[:：]\s*(.+)$/i;

/** Split a quiz line like "Question 1: What is X? Answer: Y" so the answer can sit behind a reveal. Returns null for other lines. */
export function splitQuestionAnswer(line) {
  if (typeof line !== 'string') return null;
  const m = line.match(QA_RE);
  return m ? { question: m[1].trim(), answer: m[2].trim() } : null;
}
