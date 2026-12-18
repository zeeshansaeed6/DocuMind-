// OWNER: Frontend UI. Turn the /insights JSON into plain text that reads well on screen and aloud.
const SECTIONS = [
  ['keyPoints', 'Key points'],
  ['roles', 'Roles and responsibilities'],
  ['actionItems', 'Action items'],
  ['deadlines', 'Deadlines'],
];

export function formatInsights(insights) {
  const parts = [];
  if (insights?.summary) parts.push(`Summary: ${insights.summary}`);
  for (const [key, title] of SECTIONS) {
    const items = Array.isArray(insights?.[key]) ? insights[key].filter(Boolean) : [];
    if (items.length) parts.push(`${title}:\n${items.map((item, i) => `${i + 1}. ${item}`).join('\n')}`);
  }
  return parts.join('\n\n') || "I couldn't find any insights in the document.";
}
