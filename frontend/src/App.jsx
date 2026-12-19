// OWNER: Frontend UI. Main layout composing Header, HistorySidebar, UploadPanel, ChatWindow, and InputBar.
import { useEffect, useMemo, useRef, useState } from 'react';
import { askQuestion, deleteSessionRemote, fetchHistory, getInsights, saveSessionRemote, uploadFile } from './api/client.js';
import { formatInsights } from './utils/formatInsights.js';
import ChatWindow from './components/ChatWindow.jsx';
import Header from './components/Header.jsx';
import HistorySidebar from './components/HistorySidebar.jsx';
import InputBar from './components/InputBar.jsx';
import QuickActions from './components/QuickActions.jsx';
import SampleDocs from './components/SampleDocs.jsx';
import UploadPanel from './components/UploadPanel.jsx';
import { applyTheme, loadTheme } from './utils/theme.js';
import { getSpeechSynthesis } from './hooks/useSpeechSynthesis.js';
import { stopServerAudio } from './utils/serverAudio.js';
import {
  createSession,
  deleteSessionById,
  loadHistory,
  mergeSessions,
  saveHistory,
  upsertSession,
} from './utils/storage.js';

function makeMessageId() {
  return `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/** Interrupt any spoken answer (each answer's VoiceControls resets itself on the cancel event). */
function stopSpeech() {
  getSpeechSynthesis()?.cancel();
  stopServerAudio();
}

export default function App() {
  const [sessions, setSessions] = useState(() => loadHistory());
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeDoc, setActiveDoc] = useState(null);
  const [messages, setMessages] = useState([]);
  const [incognito, setIncognito] = useState(false);
  const [language, setLanguage] = useState('en-IN');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('documind_sidebar') === 'collapsed';
    } catch {
      return false;
    }
  });
  const [theme, setTheme] = useState(() => loadTheme());
  useEffect(() => applyTheme(theme), [theme]);

  // One button: a drawer on small screens, collapse/expand on wide ones (remembered per browser).
  const toggleHistory = () => {
    if (window.matchMedia('(max-width: 900px)').matches) {
      setSidebarOpen((prev) => !prev);
      return;
    }
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('documind_sidebar', next ? 'collapsed' : 'open');
      } catch {
        /* storage blocked: still collapses for this visit */
      }
      return next;
    });
  };
  // Only a freshly generated answer is read aloud automatically, never one loaded from history.
  const [autoPlayMessageId, setAutoPlayMessageId] = useState(null);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState('');
  const [docExpired, setDocExpired] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Pull saved chats from the server, merge with this browser's copy, and push up anything the server lacks.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const remote = await fetchHistory();
      if (cancelled || !remote) return;
      const merged = mergeSessions(loadHistory(), remote);
      setSessions(merged);
      saveHistory(merged);
      const remoteById = new Map(remote.map((s) => [s.id, s]));
      merged
        .filter((s) => !remoteById.has(s.id) || remoteById.get(s.id).updatedAt < s.updatedAt)
        .forEach(saveSessionRemote);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fileInputRef = useRef(null);
  const pendingSessionRef = useRef(null);

  const latestAssistantText = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'assistant') return messages[i].text;
    }
    return '';
  }, [messages]);

  const persistMessages = (doc, nextMessages, existingSessionId) => {
    if (incognito || !doc) return existingSessionId;

    const baseSession =
      sessions.find((s) => s.id === existingSessionId) ||
      pendingSessionRef.current ||
      createSession(doc);

    const updatedSession = {
      ...baseSession,
      docId: doc.docId,
      fileName: doc.fileName,
      charCount: doc.charCount || baseSession.charCount || 0,
      preview: doc.preview ?? baseSession.preview ?? '',
      messages: nextMessages,
      updatedAt: new Date().toISOString(),
    };

    pendingSessionRef.current = updatedSession;
    const nextSessions = upsertSession(sessions, updatedSession);
    setSessions(nextSessions);
    setActiveSessionId(updatedSession.id);
    saveHistory(nextSessions);
    saveSessionRemote(updatedSession);
    return updatedSession.id;
  };

  const handleUpload = async (file) => {
    setIsUploading(true);
    setUploadError('');
    setAskError('');
    setDocExpired(false);

    try {
      const data = await uploadFile(file, { incognito });
      const nextDoc = {
        docId: data.docId,
        fileName: data.fileName,
        charCount: data.charCount,
        preview: data.preview || '',
        fromHistory: false,
      };
      setActiveDoc(nextDoc);
      setMessages([]);
      setActiveSessionId(null);
      pendingSessionRef.current = incognito ? null : createSession(nextDoc);
    } catch (err) {
      setUploadError(err.message || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendQuestion = async (questionText, { insights = false } = {}) => {
    if (!activeDoc?.docId || isAsking || docExpired) return;

    stopSpeech();
    setAutoPlayMessageId(null);

    const userMsg = {
      id: makeMessageId(),
      role: 'user',
      text: questionText,
      timestamp: new Date().toISOString(),
    };

    const withUser = [...messages, userMsg];
    setMessages(withUser);
    setIsAsking(true);
    setAskError('');

    let currentSessionId = activeSessionId;
    if (!incognito) {
      currentSessionId = persistMessages(activeDoc, withUser, currentSessionId);
    }

    try {
      const result = insights
        ? await getInsights(activeDoc.docId, language)
        : await askQuestion(activeDoc.docId, questionText, language);
      const assistantMsg = {
        id: makeMessageId(),
        role: 'assistant',
        text: insights ? formatInsights(result) : result.answer,
        language: result.language || language,
        truncated: Boolean(result.truncated),
        ...(result.sources?.length && { sources: result.sources }),
        timestamp: new Date().toISOString(),
      };
      const withAssistant = [...withUser, assistantMsg];
      setMessages(withAssistant);
      setAutoPlayMessageId(assistantMsg.id);

      if (!incognito) {
        persistMessages(activeDoc, withAssistant, currentSessionId);
      }
    } catch (err) {
      if (err.status === 404) {
        setDocExpired(true);
      }
      setAskError(err.message || 'Something went wrong while generating an answer.');
    } finally {
      setIsAsking(false);
    }
  };

  const resetWorkspace = () => {
    setAutoPlayMessageId(null);
    setActiveDoc(null);
    setMessages([]);
    setActiveSessionId(null);
    pendingSessionRef.current = null;
    setUploadError('');
    setAskError('');
    setDocExpired(false);
  };

  const handleToggleIncognito = () => {
    setIncognito((prev) => !prev);
    resetWorkspace();
    setSidebarOpen(false);
  };

  const handleSelectSession = (session) => {
    if (incognito) return;
    setAutoPlayMessageId(null);
    setActiveSessionId(session.id);
    pendingSessionRef.current = session;
    setActiveDoc({
      docId: session.docId,
      fileName: session.fileName,
      charCount: session.charCount || 0,
      preview: session.preview || '',
      fromHistory: true,
    });
    setMessages(session.messages || []);
    setUploadError('');
    setAskError('');
    setDocExpired(false);
    setSidebarOpen(false);
  };

  const handleDeleteSession = (sessionId) => {
    const nextSessions = deleteSessionById(sessions, sessionId);
    setSessions(nextSessions);
    saveHistory(nextSessions);
    deleteSessionRemote(sessionId);
    if (sessionId === activeSessionId) {
      resetWorkspace();
    }
  };

  const handleNewChat = () => {
    resetWorkspace();
    setSidebarOpen(false);
  };

  const handleRequestUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div
      className={`app-shell ${incognito ? 'is-incognito' : ''}`}
      data-language={language}
      data-latest-answer={latestAssistantText}
    >
      <Header
        activeDoc={activeDoc}
        incognito={incognito}
        onToggleIncognito={handleToggleIncognito}
        onToggleSidebar={toggleHistory}
        sidebarExpanded={sidebarOpen || !sidebarCollapsed}
        historyCount={sessions.length}
        language={language}
        onLanguageChange={setLanguage}
        theme={theme}
        onThemeChange={setTheme}
      />

      <div className="app-body">
        <HistorySidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          incognito={incognito}
          isOpen={sidebarOpen}
          collapsed={sidebarCollapsed}
          onClose={() => setSidebarOpen(false)}
          onSelectSession={handleSelectSession}
          onDeleteSession={handleDeleteSession}
          onNewChat={handleNewChat}
        />

        <main className="workspace">
          <div className={`conversation ${activeDoc && messages.length > 0 ? 'has-chat' : 'is-home'}`}>
            <ChatWindow
              activeDoc={activeDoc}
              messages={messages}
              isAsking={isAsking}
              askError={askError}
              docExpired={docExpired}
              incognito={incognito}
              language={language}
              autoPlayMessageId={autoPlayMessageId}
              onDismissError={() => setAskError('')}
              onRequestUpload={handleRequestUpload}
              onUploadSample={handleUpload}
              isUploading={isUploading}
            />

            <div className="composer">
              <UploadPanel
                activeDoc={activeDoc}
                isUploading={isUploading}
                uploadError={uploadError}
                onUpload={handleUpload}
                onClearError={() => setUploadError('')}
                fileInputRef={fileInputRef}
              />

              <InputBar
                hasDocument={Boolean(activeDoc?.docId)}
                isAsking={isAsking}
                docExpired={docExpired}
                language={language}
                onSend={handleSendQuestion}
                onInterrupt={stopSpeech}
                onAttach={handleRequestUpload}
                isUploading={isUploading}
              />

              {activeDoc ? (
                <QuickActions
                  isAsking={isAsking}
                  docExpired={docExpired}
                  onQuickAction={handleSendQuestion}
                />
              ) : (
                <SampleDocs onPick={handleUpload} onBrowse={handleRequestUpload} disabled={isUploading} />
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
