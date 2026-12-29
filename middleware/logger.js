// Module 3: Middleware & Security
// Saves unexpected errors in the file logs/error.log
const fs = require('fs'); // built-in Node module for working with files
const path = require('path'); // built-in Node module for making file addresses

// The address of the logs folder. '..' means go one folder up from middleware.
const LOG_FOLDER = path.join(__dirname, '..', 'logs');

// The address of the file inside that folder.
const LOG_FILE = path.join(LOG_FOLDER, 'error.log');

// PART 1: runs once, when the server starts.
// Creates the logs folder. If it already exists, nothing happens.
fs.mkdirSync(LOG_FOLDER, { recursive: true });

// PART 2: errorHandler.js calls this when an unexpected error happens.
async function logError(err, req) {
  // Step 1: collect the details.
  const time = new Date().toISOString();
  const method = req.method; // for example GET
  const address = req.path; // for example /api/customers
  const details = err.stack; // the error message and where it happened

  // Step 2: join them into one entry. '\n' starts a new line.
  const entry = time + ' ' + method + ' ' + address + ' ' + details + '\n';

  // Step 3: add the entry to the end of the file.
  try {
    await fs.promises.appendFile(LOG_FILE, entry);
  } catch (writeError) {
    // Saving failed, for example because the disk is full.
    // Show a message, but keep the server running.
    console.error('Could not write to the log file: ' + writeError.message);
  }
}

module.exports = { logError, LOG_FILE };
