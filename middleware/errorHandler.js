// Module 3: Middleware & Security
const { logError } = require('./logger');

// Runs when no route matched the address.
function notFound(req, res) {
  res.status(404).json({ message: 'Route not found' });
}

// Runs when any code in the app throws an error.
// Express knows this is an error handler because it has 4 parameters.
function errorHandler(err, req, res, next) {
  // Case 1: the reply has already started, so we cannot send a new one.
  // Save the error and let Express close the connection.
  if (res.headersSent) {
    logError(err, req);
    next(err);
    return;
  }

  // Case 2: the data breaks a rule in the Mongoose schema.
  if (err.name === 'ValidationError') {
    const errorList = [];

    // Go through each field that has a mistake and add it to the list.
    for (const fieldName in err.errors) {
      const fieldError = err.errors[fieldName];
      let message = fieldError.message;

      // CastError means the value has the wrong type, such as text for a number.
      if (fieldError.name === 'CastError') {
        message = 'Invalid value';
      }

      errorList.push({ field: fieldError.path, message: message });
    }

    res.status(400).json({ message: 'Validation failed', errors: errorList });
    return;
  }

  // Case 3: a value in a database search or update has the wrong type.
  if (err.name === 'CastError') {
    res.status(400).json({ message: 'Invalid value for ' + err.path });
    return;
  }

  // Case 4: the email already exists. MongoDB uses code 11000 for duplicates.
  if (err.code === 11000) {
    res.status(409).json({ message: 'Email is already registered' });
    return;
  }

  // Case 5: the request itself is bad, for example broken JSON.
  if (err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ message: 'The request could not be read' });
    return;
  }

  // Case 6: anything else is a problem in our server.
  // Save the real error for us, and show the user only a general message.
  console.error(err);
  logError(err, req);
  res.status(500).json({ message: 'Something went wrong on the server' });
}

module.exports = { notFound, errorHandler };
