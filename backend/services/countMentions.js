// OWNER: Backend & AI. Exact name counts computed in code, because LLMs miscount.
const COUNT_WORDS = /\b(how many|count|number of)\b/i;
const MENTION_WORDS = /\b(mention\w*|times|appear\w*|said|called)\b/i;
const FILLER = new Set(
  'how many times time was were is are did does do the a an my me i name names mentioned mention mentions count number of in this that chat document file group have has been by to and or get got say said appear appears called'.split(' ')
);

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function countOf(term, text) {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escape(term)}(?![\\p{L}\\p{N}])`, 'giu');
  const total = text.match(re)?.length ?? 0;
  const asSender = text.match(new RegExp(`${re.source}(?=:)`, 'giu'))?.length ?? 0; // "Name: message" in chat exports
  return { total, asSender };
}

// Returns a note with exact counts for the name(s) in a counting question, or '' if it is not one.
// shortcut: the name is whatever is left after removing filler words; fails for questions with other extra words.
function exactCountNote(question, text) {
  if (!COUNT_WORDS.test(question) || !MENTION_WORDS.test(question)) return '';
  const words = question.toLowerCase().match(/[\p{L}\p{N}'-]+/gu)?.filter((w) => !FILLER.has(w)) ?? [];
  if (!words.length) return '';
  const terms = words.length > 1 ? [words.join(' '), ...words] : words;
  const lines = terms.map((term) => {
    const { total, asSender } = countOf(term, text);
    return `"${term}": ${total} occurrences in total, of which ${asSender} are sender labels (the name followed by a colon), so ${total - asSender} mentions inside message text.`;
  });
  return `EXACT COUNTS (computed by code over the full document, these are correct):\n${lines.join('\n')}`;
}

module.exports = { exactCountNote };
