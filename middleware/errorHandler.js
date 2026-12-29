// Module 3: Middleware & Security
const { logError } = require('./logger');

// Runs when no API route matched the request.
function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// Central error handler. Express knows it is an error handler because it
// takes four arguments. Express 5 sends errors from async functions here too.
function errorHandler(err, req, res, next) {
  // The reply has already started (for example, a CSV export failed halfway),
  // so log the error and let Express close the connection.
  if (res.headersSent) {
    logError(err, req);
    return next(err);
  }

  // A Mongoose schema rule failed
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.name === 'CastError' ? 'Invalid value' : e.message,
    }));
    return res.status(400).json({ message: 'Validation failed', errors });
  }

  // A value could not be turned into the schema type
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid value for ${err.path}` });
  }

  // MongoDB unique index violation
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Email is already registered' });
  }

  // Bad request body, for example broken JSON
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ message: 'The request could not be read' });
  }

  // Anything else is our fault: log the details, but do not show them to the client.
  console.error(err);
  logError(err, req); // not awaited, so the reply does not wait for the file
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
