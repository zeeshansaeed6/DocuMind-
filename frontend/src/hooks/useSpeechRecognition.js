// OWNER: Voice. TODO: wrap the browser SpeechRecognition API (start, stop, transcript, language).
export default function useSpeechRecognition() {
  return { listening: false, transcript: '', start() {}, stop() {} };
}
