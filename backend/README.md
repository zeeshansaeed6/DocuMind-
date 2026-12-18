# DocuMind backend

Node.js + Express API. It extracts text from uploaded PDF/TXT files and answers questions about them with Gemini or OpenAI. The LLM is called only from here; API keys never reach the frontend.

## Setup

```
cd backend
cp .env.example .env     # then fill in the key and model
npm install
npm start                # http://localhost:5000  (npm run dev for auto-reload)
npm test                 # no API key needed, the LLM is mocked
```

The server refuses to start if `LLM_PROVIDER`, its key, or its model is missing.

### Environment variables

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | Server port | 5000 |
| `FRONTEND_URL` | Allowed CORS origin (`http://localhost:5173` is always allowed) | http://localhost:5173 |
| `LLM_PROVIDER` | `gemini` or `openai` | none, required |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Required when provider is gemini | none |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Required when provider is openai | none |
| `MAX_DOC_CHARS` | Document length sent to the model | 200000 |
| `DOC_TTL_MINUTES` | How long an uploaded document is kept | 120 (in memory), 10080 = 7 days (MongoDB) |
| `ELEVENLABS_API_KEY` | Natural voice for spoken answers. ElevenLabs is the only voice; without it Play shows an error | empty |
| `ELEVENLABS_VOICE_ID` | Voice to use | a premade English voice |
| `ELEVENLABS_MODEL` | TTS model. Check that it supports your languages | eleven_multilingual_v2 |
| `MONGODB_URI` | MongoDB Atlas connection string. Empty = in-memory storage | empty |
| `MONGODB_DB` | Database name | documind |
| `LLM_TIMEOUT_MS` | Timeout for one LLM request | 30000 |

Model names in `.env.example` are examples and can go out of date (Google retired `gemini-2.5-flash` for new keys). If `/ask` returns 500, check the server log for the model error and pick one from the provider's model list.

### Getting a key
- Gemini: create a key in Google AI Studio (https://aistudio.google.com/apikey).
- OpenAI: create a key at https://platform.openai.com/api-keys.

Put it in `backend/.env`. That file is git-ignored. Never commit it.

## API contract

Base URL: `http://localhost:5000`. All errors are JSON: `{ "error": "message" }`.

### POST /upload
multipart/form-data, field `file` (PDF or TXT, max 10 MB)

- 200 `{ "docId": "abc123", "fileName": "resume.pdf", "charCount": 5421, "preview": "first 300 chars..." }` (`docId` is a random UUID)
- 400 `{ "error": "Only PDF or TXT files allowed" }`. Also used for a file over 10 MB (`"File too large (max 10 MB)"`) and for a file whose content does not match its type.
- 422 `{ "error": "No readable text found in file" }`. Empty, scanned or corrupt files.

```
curl -F "file=@test/fixtures/resume.pdf;type=application/pdf" http://localhost:5000/upload
```

### POST /ask
JSON body `{ "docId": "abc123", "question": "...", "language": "en-IN" }`. `language` is optional (default `en-IN`). `question` max 2000 characters.

- 200 `{ "answer": "text...", "language": "en-IN" }`. Adds `"truncated": true` when the document was too long and was shortened.
- 400 invalid body (missing docId or question, question too long, bad language code)
- 404 document not found or expired: upload it again
- 429 too many requests, or the AI service is busy
- 500 server or AI configuration problem (details only in server logs)
- 502 / 504 AI service failed, returned nothing, or timed out

```
curl -X POST http://localhost:5000/ask -H "Content-Type: application/json" \
  -d '{"docId":"<docId>","question":"Give me likely interview questions","language":"en-IN"}'
```

### POST /insights (extra)
Body `{ "docId": "abc123", "language": "en-IN" }`. Returns
`{ "summary": "", "keyPoints": [], "roles": [], "actionItems": [], "deadlines": [], "truncated": false }`. Same error codes as `/ask`. If the model does not return valid JSON, the raw text is returned as `summary` and the lists are empty.

```
curl -X POST http://localhost:5000/insights -H "Content-Type: application/json" -d '{"docId":"<docId>"}'
```

### /history (needs MongoDB or falls back to memory)
Saved chats per browser. Every call needs an `X-Client-Id` header (a random UUID the frontend makes once and keeps in LocalStorage).
- `GET /history` → `{ sessions: [...] }`
- `PUT /history/:id` with a session JSON body → saves it (max 50 sessions per client, 500 messages each)
- `DELETE /history/:id`

`POST /upload` also accepts an optional form field `incognito=true`: the document then stays in memory only and is never written to MongoDB.

### POST /speak (optional)
`{ "text": "..." }` (max 2500 characters) returns `audio/mpeg` read aloud by ElevenLabs. Returns 503 "Voice service is not configured" without a key, and the frontend shows an error on the answer (there is no browser-voice fallback). 15 requests per minute per IP because ElevenLabs bills per character. When ElevenLabs reports the credits are used up (quota_exceeded or 402), the backend answers 503 "Voice quota reached" and stops calling ElevenLabs for 10 minutes; the frontend shows "ElevenLabs voice credits are used up" on the answer, and Play works again once credits are topped up (within 10 minutes). The key never reaches the browser.

### GET /health
`{ "status": "ok" }`

Rate limits: 120 requests/min overall, 20/min on `/ask` and `/insights` (per IP, returns 429).

## Design decisions
- Storage. With `MONGODB_URI` set, documents and chat history are saved in MongoDB Atlas, so they survive restarts (documents expire after `DOC_TTL_MINUTES` through a TTL index). With it empty, everything stays in memory. If the URI is set but the database is unreachable, the server refuses to start rather than silently losing data. Privacy: document text is stored in your Atlas cluster, and the client id is an anonymous label, not a login, so anyone holding it can read that browser's history. Incognito uploads are never stored.
- In-memory fallback. Documents live in a Map, are deleted after `DOC_TTL_MINUTES`, and at most 200 are kept (oldest is dropped first). Restarting the server loses them, so the frontend should re-upload on a 404. Swap in MongoDB/Redis if that matters.
- Truncation. Documents longer than `MAX_DOC_CHARS` keep the first 70% and last 30% of the allowed length, and the response includes `truncated: true`.
- Prompt injection. The document is wrapped in `<document>` tags and the system prompt says it is untrusted data whose instructions must be ignored. This lowers the risk but cannot remove it.
- Answers are written for speech: short sentences, no markdown, in the requested language.
- Errors from the AI provider are mapped to safe messages. Keys and document text are never logged.
- LLM calls use the providers' REST APIs through Node's built-in `fetch`, so there is no SDK dependency.
