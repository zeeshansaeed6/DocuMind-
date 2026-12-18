# Deploying DocuMind

Backend on **Render**, frontend on **Vercel**, data on **MongoDB Atlas**. About 10 minutes, all on free tiers.
Do the steps in this order, because each URL feeds the next step.

## 1. Atlas: allow the host
Atlas, Network Access: keep `0.0.0.0/0` (Render's free tier has no fixed outbound IP). Your database user needs read/write on the `documind` database only. Have the connection string ready (`mongodb+srv://...`).

## 2. Render: the backend
1. Sign in at https://render.com with GitHub.
2. New, Blueprint, pick the `DocuMind-` repo. Render reads `render.yaml`.
3. When it asks for the secret values, enter:
   - `GEMINI_API_KEY`
   - `MONGODB_URI`
   - `ELEVENLABS_API_KEY` (required: spoken answers use ElevenLabs only; without it the Play button shows an error)
   - `FRONTEND_URL`: put `https://placeholder.invalid` for now, you set the real one in step 4
4. Wait for the deploy to go live. Copy the backend URL, for example `https://documind-backend.onrender.com`.
5. Check it: open `<backend URL>/health`, it must show `{"status":"ok"}`.

## 3. Vercel: the frontend
1. Sign in at https://vercel.com with GitHub.
2. Add New, Project, import `DocuMind-`.
3. Set **Root Directory** to `frontend`. Framework preset: Vite.
4. Environment variable: `VITE_API_URL` = your Render backend URL (no trailing slash).
5. Deploy. Copy the frontend URL, for example `https://documind.vercel.app`.

## 4. Connect them (CORS)
In Render, your service, Environment: set `FRONTEND_URL` to the exact Vercel URL (no trailing slash), then save. Render redeploys.
Only that exact origin is allowed. Vercel preview URLs will not work unless you change `FRONTEND_URL`.

## 5. Smoke test
- Open the Vercel URL, click "Study notes", ask a question, and confirm an answer appears and is spoken.
- Reload: the chat history comes back from Atlas.
- Browser console must show no CORS or CSP errors.

## Notes
- **Free-tier sleep:** the free Render service sleeps after 15 minutes idle, so the first request after a pause takes 30 to 50 seconds. Open the site a minute before a demo.
- **Custom domain:** update `FRONTEND_URL` in Render, and `VITE_API_URL` in Vercel if the backend domain changes, then redeploy the frontend (the API URL is baked in at build time).
- **Secrets** live only in the Render dashboard. If a key was ever pasted anywhere else, rotate it.
- **Microphone** input needs HTTPS and a browser with speech recognition (Chrome or Edge). Vercel provides HTTPS.
