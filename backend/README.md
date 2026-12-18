# DocuMind backend

Run: `cp .env.example .env`, then `npm install && npm run dev` (port 5000). Responses are currently MOCKS.

## POST /upload
multipart/form-data, field `file` (PDF or TXT, max 10 MB)

- 200 `{ "docId": "abc123", "fileName": "resume.pdf", "charCount": 5421, "preview": "first 300 chars..." }`
- 400 `{ "error": "Only PDF or TXT files allowed" }`
- 422 `{ "error": "No readable text found in file" }`

```
curl -F "file=@notes.txt;type=text/plain" http://localhost:5000/upload
```

## POST /ask
JSON body `{ "docId": "abc123", "question": "...", "language": "en-IN" }`

- 200 `{ "answer": "...", "language": "en-IN" }`
- 4xx/5xx `{ "error": "message" }`

```
curl -X POST http://localhost:5000/ask -H "Content-Type: application/json" \
  -d '{"docId":"abc123","question":"What is this about?","language":"en-IN"}'
```
