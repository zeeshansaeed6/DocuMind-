// OWNER: Frontend UI. TODO: compose UploadPanel, HistorySidebar, ChatWindow, InputBar, VoiceControls.
import UploadPanel from './components/UploadPanel.jsx';
import ChatWindow from './components/ChatWindow.jsx';

export default function App() {
  return (
    <div>
      <h1>DocuMind</h1>
      <UploadPanel />
      <ChatWindow />
    </div>
  );
}
