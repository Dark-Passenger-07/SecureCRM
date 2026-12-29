// Module 3: Middleware & Security
// Writes unexpected errors to logs/error.log using the Node.js fs module.
const fs = require('fs');
const path = require('path');

const LOG_FOLDER = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_FOLDER, 'error.log');

// Synchronous: runs once while the app is starting, so blocking is fine here.
fs.mkdirSync(LOG_FOLDER, { recursive: true });

// Asynchronous: runs while the server is busy, so it must not block other requests.
async function logError(err, req) {
  const line = `${new Date().toISOString()} ${req.method} ${req.path} ${err.stack}\n`;
  try {
    await fs.promises.appendFile(LOG_FILE, line);
  } catch (writeError) {
    // A full disk, for example, must not crash the server.
    console.error(`Could not write to the log file: ${writeError.message}`);
  }
}

module.exports = { logError, LOG_FILE };
