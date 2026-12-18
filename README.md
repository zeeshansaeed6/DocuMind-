# DocuMind

An AI document assistant. Upload a PDF or TXT file, ask questions by typing or speaking, and get answers that come **only from your document**, shown on screen and **read aloud in your language** (English, Hindi, Telugu, Urdu).

- **Live app:** https://docu-mind-azure-three.vercel.app/
- **Live API:** https://documind-backend-npo1.onrender.com (`/health` shows `{"status":"ok"}`)
- **Repo:** https://github.com/zeeshansaeed6/DocuMind-

> The backend runs on a free Render plan, so the first request after 15 idle minutes can take 30 to 50 seconds. Open the site a minute before a demo.

## Who it is for
Students with study notes, job seekers with a resume, and professionals with meeting notes or chat exports: anyone who needs a quick, trustworthy answer from their own document without reading all of it. See [PRODUCT.md](PRODUCT.md).

## Features

**Documents**
- Attach a `.pdf` or `.txt` (max 10 MB) with the **+** button in the input bar, or drop a file anywhere on the page.
- Extracted character count, text preview, replace-document button, and clear errors for wrong types, empty or scanned files.
- Three one-click **sample documents** (study notes, meeting notes, a resume) so anyone can try it without a file.

**Questions and answers**
- Ask anything (`Enter` to send, `Shift+Enter` for a new line, 2000 characters max).
- **Grounded answers:** the model may use only the document. If the document does not say, the answer says so.
- **Quick actions:** Summarize, Key points, Explain simply, Quiz me (answers hidden behind a "Show answer" toggle), Full insights, plus under *More*: Flashcards, Action items & deadlines, Roles & responsibilities, Interview questions.
- **Exact name-mention counting** for chat exports (counted in code, not guessed by the model).
- Answers are formatted (lists, bold) and a notice shows when a long document was truncated.

**Voice and languages**
- **Voice input:** speak your question with the browser Speech Recognition API (Chrome or Edge, HTTPS, mic permission).
- **Spoken answers:** every new answer is read aloud with **ElevenLabs** (natural voice, `eleven_multilingual_v2`). Play, Pause, Resume, Repeat and Stop controls; asking a new question or starting the mic interrupts playback.
- **ElevenLabs is the only voice.** There is no browser-voice fallback. If it fails (credits used up, busy, network, autoplay blocked) the answer shows a clear message and Play retries.
- **Languages:** English (`en-IN`), Hindi (`hi-IN`), Telugu (`te-IN`), Urdu (`ur-IN`) for speech input, spoken answers and `/ask` replies.

**History and privacy**
- Chats are saved in the browser and synced to MongoDB Atlas under an anonymous per-browser id (no accounts, no cookies). If you clear the browser's storage, the history comes back from the server on the next visit (same browser id).
- **Incognito mode:** nothing is saved, locally or on the server, and saved history is hidden while it is on.
- Delete any conversation; uploaded documents expire automatically (TTL).

**Interface**
- Claude-style layout: one centred conversation, a slim header, the attached document as a chip above the input, quick actions (or samples) under it.
- **Collapsible history sidebar** (remembered per browser; a drawer on phones).
- **Theme switch:** System, Light or Dark (remembered per browser).
- "Rubricated manuscript" look: vellum paper, blue-black ink, one vermilion accent, Literata serif for reading and Albert Sans for controls, light glass on cards and overlays. See [DESIGN.md](DESIGN.md).
- Responsive down to phone width, keyboard accessible, visible focus, reduced-motion respected.

## Example uses
- **Resume:** likely interview questions from your skills and projects.
- **Job description:** key skills, responsibilities and topics to prepare.
- **WhatsApp group export:** exact mention counts, messages that need a reply, draft responses.
- **Meeting notes or a Meet summary:** decisions, action items, owners and deadlines.
- **Study notes:** a summary, flashcards, or a quiz with hidden answers.

## Architecture

```text
Browser (React + Vite)
  ├─ POST /upload   ─┐
  ├─ POST /ask       │
  ├─ POST /insights  ├─► Express API ─► extract text ─► MongoDB Atlas (documents, TTL)
  ├─ POST /speak     │                 └─► Gemini / OpenAI (answers)
  └─ GET|PUT|DELETE /history ─┘          └─► ElevenLabs (speech)
```

API keys exist only on the backend. The browser never sees a Gemini, OpenAI, ElevenLabs or MongoDB secret.

## Stack
| Layer | Tech |
|---|---|
| Frontend | React 18, Vite 8, Web Speech API (input), plain CSS with design tokens |
| Backend | Node 20+ (tested on 24), Express 4, Multer 2, `pdf-parse`, `helmet`, `express-rate-limit`, `cors`, `dotenv` |
| Data | MongoDB Atlas (`mongodb` driver): documents with a TTL index, sessions per anonymous client id. Falls back to in-memory if `MONGODB_URI` is empty |
| AI | Google Gemini (default `gemini-3.5-flash-lite`) or OpenAI, called only from the backend |
| Voice | ElevenLabs text-to-speech through `POST /speak` |
| Hosting | Vercel (frontend), Render (backend), Atlas (database) |
| Tests | Node built-in runner (`node --test`) plus `supertest` for the API |

## Project structure
```text
DocuMind-/
├── backend/
│   ├── app.js, server.js      # Express app (helmet, CORS, rate limits), startup
│   ├── routes/                # upload, ask, insights, history, speak, validate
│   ├── services/              # llm, extractText, countMentions, tts
│   ├── store/                 # db (Atlas), documents (TTL), history (sessions)
│   ├── utils/                 # http helpers
│   ├── test/                  # route and unit tests (LLM mocked)
│   └── README.md              # exact API contract and env vars
├── frontend/
│   ├── index.html, vite.config.js, vercel.json
│   ├── public/samples/        # sample documents
│   ├── src/
│   │   ├── App.jsx            # state and layout
│   │   ├── api/client.js      # backend client
│   │   ├── components/        # Header, HistorySidebar, ChatWindow, MessageBubble,
│   │   │                      # InputBar, UploadPanel, QuickActions, SampleDocs,
│   │   │                      # VoiceControls, MicButton, LanguageSelector, ThemeToggle
│   │   ├── hooks/             # useSpeechSynthesis (ElevenLabs playback), useSpeechRecognition
│   │   ├── utils/             # storage, formatAnswer, formatInsights, serverAudio, theme, ...
│   │   └── styles.css         # all styling and theme tokens
│   └── test/                  # frontend unit tests
├── render.yaml                # Render blueprint for the backend
├── DEPLOY.md                  # step-by-step hosting guide
├── PRODUCT.md, DESIGN.md      # product context and design system
└── README.md
```

## Run it locally

Requirements: Node 20 or newer, a Gemini (or OpenAI) key, optionally an ElevenLabs key and a MongoDB Atlas URI.

```bash
# 1. Backend  ->  http://localhost:5000
cd backend
cp .env.example .env     # fill in the values below
npm install
npm run dev              # or: npm start

# 2. Frontend ->  http://localhost:5173
cd frontend
cp .env.example .env     # VITE_API_URL=http://localhost:5000
npm install
npm run dev
```

Put secrets only in `backend/.env`. It is git-ignored; never commit it.

### Backend environment variables
| Variable | Meaning | Default |
|---|---|---|
| `PORT` | Server port | 5000 |
| `FRONTEND_URL` | Exact frontend origin allowed by CORS (localhost is allowed outside production) | http://localhost:5173 |
| `LLM_PROVIDER` | `gemini` or `openai` | required |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Needed for Gemini | required for gemini |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Needed for OpenAI | required for openai |
| `ELEVENLABS_API_KEY` | Spoken answers. Without it, Play shows an error | empty |
| `ELEVENLABS_VOICE_ID`, `ELEVENLABS_MODEL` | Voice and TTS model | premade English voice, `eleven_multilingual_v2` |
| `MONGODB_URI`, `MONGODB_DB` | Atlas connection and database name | empty (in-memory), `documind` |
| `MAX_DOC_CHARS` | Document length sent to the model | 200000 |
| `DOC_TTL_MINUTES` | How long uploaded documents are kept | 120 in memory, 7 days on Atlas |
| `LLM_TIMEOUT_MS` | Timeout for one model call | 30000 |
| `TRUST_PROXY` | Set to `1` behind a proxy such as Render | unset |

The server refuses to start if the chosen provider, key or model is missing. Frontend: `VITE_API_URL` (baked into the build, not a secret).

## API summary
All errors are JSON `{ "error": "message" }`. Full contract: [backend/README.md](backend/README.md).

| Endpoint | Purpose |
|---|---|
| `GET /health` | Liveness check |
| `POST /upload` | Multipart `file` (PDF or TXT, 10 MB); optional `incognito=true` to keep it out of the database. Returns `docId`, `fileName`, `charCount`, `preview` |
| `POST /ask` | `{ docId, question, language }` returns a grounded answer |
| `POST /insights` | `{ docId, language }` returns `summary`, `keyPoints`, `roles`, `actionItems`, `deadlines`, `truncated` |
| `POST /speak` | `{ text }` (max 2500 chars) returns `audio/mpeg` from ElevenLabs |
| `GET / PUT / DELETE /history` | Per-browser chat history, identified by the `X-Client-Id` header |

## Security
- Keys stay on the backend. Never put a key in frontend code.
- Strict **CORS allowlist** from `FRONTEND_URL` (methods GET, POST, PUT, DELETE; headers Content-Type, X-Client-Id).
- `helmet` headers; a **Content-Security-Policy** is embedded in the production frontend build; Vercel adds HSTS, `X-Frame-Options: DENY`, `nosniff`, and `Permissions-Policy: microphone=(self)`.
- Uploads are checked by type, size and real content; malformed uploads return a clean 400.
- **Rate limits:** global 120/min, `/upload` 30, `/ask` and `/insights` 20, `/speak` 15, `/history` 120.
- Source maps are off in production, and `npm audit` reports 0 vulnerabilities in both packages.
- No accounts, cookies, OAuth or webhooks, so those checklist items do not apply.

## Tests and build
```bash
cd backend  && npm test        # 52 tests, LLM mocked, no key needed
cd frontend && npm test        # 25 tests
cd frontend && npm run build   # production bundle
```
Beyond unit tests, the app was exercised end to end in real Chrome (upload, ask, quick actions, quiz reveal, voice, history sync, incognito, theme, collapse, mobile, dark mode) on both localhost and the live site. The microphone cannot be automated and needs a manual check.

## Deploying
Hosting guide (Atlas, Render, Vercel, CORS, smoke test): [DEPLOY.md](DEPLOY.md). Short version:
1. **Render** (backend): Blueprint from `render.yaml`; set `GEMINI_API_KEY`, `MONGODB_URI`, `ELEVENLABS_API_KEY`, `FRONTEND_URL`.
2. **Vercel** (frontend): root directory `frontend`, env `VITE_API_URL` = the Render URL.
3. Set `FRONTEND_URL` on Render to the exact Vercel URL so CORS allows it.
4. Merging to `main` redeploys both. Vercel preview URLs are blocked by CORS unless `FRONTEND_URL` matches.
5. In Atlas, narrow Network Access from `0.0.0.0/0` if your host has fixed IPs, and rotate any secret that was ever shared.

## Troubleshooting
| Symptom | Likely cause and fix |
|---|---|
| First request is very slow | Render free plan was asleep; wait up to 50 seconds |
| `/ask` returns 500 | The Gemini or OpenAI model name is retired or not available to your key; set a current model in `.env` |
| Answers are silent, or Play shows "credits are used up" | ElevenLabs credits or key; check the plan and `ELEVENLABS_API_KEY` (after a top-up, allow up to 10 minutes for the server's pause to end) |
| "Voice is busy" | ElevenLabs rate limit; wait a moment and press Play |
| Browser shows a CORS error | `FRONTEND_URL` does not exactly match the site's origin |
| Mic button missing or denied | Use Chrome or Edge over HTTPS and allow microphone access |
| Upload says "No readable text" | The PDF is scanned or empty; use a text-based PDF or a TXT |
| Document expired message | Documents expire (TTL) or the server restarted; attach the file again |

## Known limits
- Text-based PDFs only (no OCR for scans). Very long documents are truncated to `MAX_DOC_CHARS` and flagged.
- Spoken answers need ElevenLabs credits and are limited to 2500 characters per request.
- Voice input depends on the browser's Speech Recognition support and language packs.
- Hindi, Telugu and Urdu voice quality depends on the ElevenLabs model and voice; tune `ELEVENLABS_MODEL` and `ELEVENLABS_VOICE_ID` if needed.

## Branch and PR workflow
`main` is protected: no direct pushes. Work on a branch, open a PR into `main`, get a review, then merge. Pull `main` often. Never commit `.env`, `node_modules` or real keys.

## Team
| Person | Area |
|---|---|
| [Zeeshan Saeed](https://github.com/zeeshansaeed6) | Backend, AI, storage, security, deployment |
| [Ashwin Kumar](https://github.com/Ashwin007-ai) | Voice input and output |
| [MdSuaif](https://github.com/MdSuaif) | Chat UI, upload, history, incognito |
