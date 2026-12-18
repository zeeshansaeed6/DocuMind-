// OWNER: Backend & AI. Express app (no listen) so tests can import it.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { httpError } = require('./utils/http');

const limiter = (limit) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please slow down and try again shortly.' },
  });

const app = express();
app.disable('x-powered-by');
// Behind a host or proxy every request shares its IP, so rate limits only work if Express trusts the forwarded address. Set TRUST_PROXY=1 there.
if (process.env.TRUST_PROXY) app.set('trust proxy', /^\d+$/.test(process.env.TRUST_PROXY) ? Number(process.env.TRUST_PROXY) : process.env.TRUST_PROXY);
app.use(helmet());
// Strict origin allowlist, only the methods and headers the app uses, no credentials.
app.use(
  cors({
    // localhost is only allowed outside production, so a deployed API accepts just FRONTEND_URL
    origin: [process.env.FRONTEND_URL || 'http://localhost:5173', ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173'])],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'X-Client-Id'],
    maxAge: 600,
  })
);
app.use(limiter(120));
// History bodies hold whole chats, so this route gets its own larger JSON limit before the global one.
app.use('/history', limiter(120), express.json({ limit: '1mb' }), require('./routes/history'));
app.use(express.json({ limit: '20kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/upload', limiter(30), require('./routes/upload'));
app.use('/ask', limiter(20), require('./routes/ask'));
app.use('/insights', limiter(20), require('./routes/insights'));
app.use('/speak', limiter(15), require('./routes/speak')); // paid voice API: tighter limit

app.use((req, res, next) => next(httpError(404, 'Not found')));

// Central error handler: always { error }, never a stack trace.
app.use((err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File too large (max 10 MB)' : 'Only PDF or TXT files allowed';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body too large';
  } else if (status === 500 && !err.expose && /^(Malformed part header|Unexpected end of form|Multipart:|Unsupported content type)/i.test(err.message)) {
    status = 400; // broken multipart body from the client, not a server fault
    message = 'Malformed upload';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  }
  if (status >= 500 && !err.expose) {
    console.error('Unhandled error:', err.message); // message only: never log keys or document text
    message = 'Something went wrong on the server';
  }
  res.status(status).json({ error: message });
});

module.exports = { app, limiter };
