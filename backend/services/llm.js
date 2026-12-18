// OWNER: Backend & AI.
// TODO: call Gemini or OpenAI (per LLM_PROVIDER) with a grounding prompt:
// answer ONLY from the document text, reply in `language`, say so if the answer is not in the document.
async function askLLM({ documentText, question, language }) {
  throw new Error('askLLM not implemented');
}

module.exports = { askLLM };
