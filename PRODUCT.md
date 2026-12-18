# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People with a document they do not have time to read: students with study notes, job seekers with a resume, professionals with meeting notes or chats. They upload a PDF or TXT, then ask questions by typing or speaking and get short answers grounded only in that document, shown and read aloud in English, Hindi, Telugu, Urdu and other languages. Confirmed by the owner: this is the main user. Hackathon judges also see the first impression (inferred, not confirmed as primary).

## Product Purpose

DocuMind turns an uploaded document into something you can question and listen to. Success is a correct, grounded answer in seconds, by voice or text, in the user's own language, with the chat remembered across visits.

## Positioning

Answers come only from the user's own document, with an honest "couldn't find that" when the document does not say, and the whole loop works by voice in several languages.

## Operating Context

Single-page web app. Frontend on Vercel, backend on Render, data on MongoDB Atlas, answers from Gemini, natural voice from ElevenLabs with the browser voice as fallback. Used on desktop and phones. Chat history syncs per anonymous browser id; incognito mode stores nothing.

## Capabilities and Constraints

Upload PDF/TXT (10 MB), ask by text or mic, quick actions (summarize, key points, explain simply, quiz with answer reveal, flashcards, action items, roles, interview questions, full insights), spoken answers with play/pause/resume/repeat/stop, language picker, saved chat history with sync, incognito mode, sample documents. The redesign must keep every one of these behaviors and all logic exactly as they are. Only the visual layer (styles, layout, markup, fonts) may change; the backend, API, tests of logic, and deployment files are out of scope.

## Brand Commitments

Name: DocuMind. No logo asset beyond a simple mark. No binding visual commitments from the owner; the owner asked for an elegant result and does not want it to look like a generic AI chat template.

## Evidence on Hand

Real sample documents in frontend/public/samples (study notes, meeting notes, resume). No testimonials, customers or metrics exist and none may be invented.

## Product Principles

- Reading and hearing the answer is the point: the answer is the loudest thing on screen.
- Never slower or harder than before: the main actions stay one tap away.
- Honest and grounded: show what the document says, nothing decorative that implies more.
- Calm over busy: no ornament that competes with the text.

## Accessibility & Inclusion

Used in several languages including right-to-left Urdu and Arabic. Voice is a primary input and output. Keyboard and screen-reader support, visible focus, and reduced-motion respect must be kept or improved.
