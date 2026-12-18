require('dotenv').config();
const { app } = require('./app');
const { assertConfig } = require('./services/llm');

try {
  assertConfig(); // fail fast if the provider key or model is missing
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const port = process.env.PORT || 5000;
const server = app.listen(port, () => console.log(`DocuMind backend on :${port}`));

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref(); // force exit if connections hang
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
