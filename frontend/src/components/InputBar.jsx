// OWNER: Frontend UI (mic button slot: Voice). TODO: text input + send, call askQuestion.
export default function InputBar() {
  return (
    <div>
      <input placeholder="Ask a question..." />
      {/* MIC BUTTON SLOT (Voice owner): render mic button here using useSpeechRecognition */}
    </div>
  );
}
