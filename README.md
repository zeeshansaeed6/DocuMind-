# DocuMind

AI-powered document assistant: upload a PDF or TXT file, ask questions by text or voice, and get grounded answers displayed as text and spoken aloud.

## Features
- **Document upload**: File picker and drag-and-drop for `.pdf` and `.txt` files (max 10 MB) with extracted character count and text preview.
- **Grounded Q&A & quick actions**: Ask custom questions (`Enter` to send, `Shift+Enter` for a new line) or run one-click prompts for *Summarize*, *Key points*, *Action items & deadlines*, *Roles & responsibilities*, and *Interview questions*.
- **Voice input & spoken answers**: Speak questions with the browser `SpeechRecognition` API (`MicButton`) and listen to responses via `speechSynthesis` (`VoiceControls` with auto-play on new answers, play/pause/resume/repeat/stop, and interruption when asking or starting the mic).
- **Multilingual support**: Switch between English (`en-IN`), Hindi (`hi-IN`), Urdu (`ur-IN`), and Telugu (`te-IN`) for speech input, spoken playback, and `/ask` responses.
- **Chat history & incognito mode**: Conversations are saved in `LocalStorage` with open/delete controls; incognito mode isolates private sessions and hides saved history without writing anything to storage.
- **Backend security**: API keys stay strictly on the backend (`backend/.env`), paired with `helmet`, CORS origin validation, file type/content validation, and rate limiting.

## Example Use Cases
- **Resume**: Request tailored interview questions based on skills, projects, and experience.
- **Job description (TXT/PDF)**: Identify key skills, responsibilities, and topics to prepare.
- **WhatsApp group chat export**: Count exact name mentions, spot messages needing replies, and draft responses.
- **Google Meet summary / notes**: Extract decisions made, action items, owners, and deadlines.

## Stack
- **Frontend**: React 18, Vite, Web Speech API (`SpeechRecognition` & `speechSynthesis`)
- **Backend**: Node.js, Express, Multer 2, `pdf-parse`, `cors`, `dotenv`, `helmet`, `express-rate-limit`
- **LLM**: Google Gemini or OpenAI (called exclusively from the backend)
- **Tests**: Node built-in test runner (`node --test`) + `supertest` (backend)

## Architecture & Project Structure
```text
React frontend -> POST /upload, POST /ask -> Express backend -> extract text (in-memory TTL store by docId) -> Gemini / OpenAI
```

```text
DocuMind-/
├── backend/
│   ├── routes/         # /upload, /ask, /insights, /health
│   ├── services/       # PDF/TXT extraction & Gemini/OpenAI integration
│   ├── store/          # In-memory document store with TTL & capacity cap
│   ├── test/           # Unit & route tests with mocked LLM
│   └── README.md       # Backend setup, env vars & exact API contract
└── frontend/
    ├── src/
    │   ├── api/        # Backend HTTP client (client.js)
    │   ├── components/ # Header, UploadPanel, HistorySidebar, ChatWindow, MessageBubble, InputBar, MicButton, LanguageSelector, VoiceControls
    │   ├── hooks/      # useSpeechRecognition, useSpeechSynthesis
    │   └── utils/      # fileValidation, formatAnswer, storage, voiceSupport
    └── test/           # Frontend unit tests
```

See [backend/README.md](backend/README.md) for the full API contract and backend environment configuration.

## Setup & Running Locally

### 1. Backend (`http://localhost:5000`)
```bash
cd backend
cp .env.example .env   # Set LLM_PROVIDER, API key, and model
npm install
npm run dev            # or: npm start
```

### 2. Frontend (`http://localhost:5173`)
```bash
cd frontend
cp .env.example .env   # Defaults VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

Add your Gemini or OpenAI API key only to `backend/.env`. Never commit `.env`.

### 3. Tests & Production Build
```bash
cd backend && npm test       # Backend tests (LLM mocked, no API key needed)
cd frontend && npm test      # Frontend unit tests
cd frontend && npm run build # Production Vite bundle
```

## Branch and PR workflow
`main` is protected: no direct pushes. Work on your branch, open a PR into `main`, get one review, then merge. Pull `main` often.

## Team ownership
| Person | Branch | Area |
|---|---|---|
| Backend & AI | `feature/backend` | `backend/` |
| Chat UI | `feature/frontend-ui` | upload, chat, history, incognito, `api/client.js` |
| Voice | `feature/voice` | `VoiceControls`, `LanguageSelector`, speech hooks, `MicButton` |

## Contributors
- [Zeeshan Saeed](https://github.com/zeeshansaeed6): backend and AI
- [Ashwin Kumar](https://github.com/Ashwin007-ai): voice input and output
- [MdSuaif](https://github.com/MdSuaif): chat UI, upload, history and incognito
