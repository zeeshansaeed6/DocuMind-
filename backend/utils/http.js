// Small helpers shared by routes: typed HTTP errors and async error propagation.
function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  err.expose = true; // message is safe to show the client
  return err;
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = { httpError, wrap };
