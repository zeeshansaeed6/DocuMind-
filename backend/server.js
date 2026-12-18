require('dotenv').config();
const { app } = require('./app');
const { assertConfig } = require('./services/llm');
const { connectDb, closeDb } = require('./store/db');

async function start() {
  assertConfig(); // fail fast if the provider key or model is missing
  const db = await connectDb(); // fail fast if MONGODB_URI is set but unreachable
  console.log(db ? 'MongoDB connected: documents and chat history are saved' : 'No MONGODB_URI: using in-memory storage');

  const port = process.env.PORT || 5000;
  const server = app.listen(port, () => console.log(`DocuMind backend on :${port}`));

  const shutdown = () => {
    server.close(() => closeDb().finally(() => process.exit(0)));
    setTimeout(() => process.exit(1), 5000).unref(); // force exit if connections hang
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
