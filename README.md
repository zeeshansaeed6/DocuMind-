# DocuMind

AI document assistant: upload a PDF or TXT, ask questions by text or voice, get an answer grounded in the document, shown as text and spoken aloud.

## Features
- PDF/TXT upload (max 10 MB)
- Text and voice questions, multilingual
- Answers grounded in the document, read aloud (play/pause/resume/repeat/stop)
- Chat history and incognito mode

## Stack
Node.js + Express (Multer, pdf-parse, cors, dotenv) · React (Vite) · Gemini or OpenAI, called from the backend only.

## Architecture
React frontend -> `POST /upload`, `POST /ask` -> Express backend -> extract text, store in memory by `docId` -> LLM with grounding prompt. API keys live only in `backend/.env`. See [backend/README.md](backend/README.md) for the API contract.

## Setup
```
cd backend && cp .env.example .env && npm install && npm run dev     # :5000
cd frontend && cp .env.example .env && npm install && npm run dev    # :5173
```
Add your Gemini/OpenAI key to `backend/.env`. Never commit `.env`.

## Branch and PR workflow
`main` is protected: no direct pushes. Work on your branch, open a PR into `main`, get one review, then merge. Pull `main` often.

## Team ownership
| Person | Branch | Area |
|---|---|---|
| Backend & AI | `feature/backend` | `backend/` |
| Chat UI | `feature/frontend-ui` | upload, chat, history, incognito, `api/client.js` |
| Voice | `feature/voice` | VoiceControls, LanguageSelector, speech hooks, mic button |

## Contributors
- [Zeeshan Saeed](https://github.com/zeeshansaeed6): backend and AI
- [Ashwin Kumar](https://github.com/Ashwin007-ai): voice input and output
- [MdSuaif](https://github.com/MdSuaif): chat UI, upload, history and incognito
