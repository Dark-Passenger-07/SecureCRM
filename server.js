// Module 1: Database & Configuration
// Entry point: load settings, connect to the database, then start listening.

// dotenv runs first so process.env is filled before any other file reads it.
require('dotenv').config({ quiet: true });

const connectDB = require('./config/db');
const app = require('./app');

async function start() {
  // Tokens cannot be signed safely without a secret, so refuse to start.
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET is missing. Add it to the .env file.');
    process.exit(1);
  }

  await connectDB();

  const port = process.env.PORT || 5000;
  app.listen(port, (err) => {
    if (err) {
      console.error(`Could not start the server: ${err.message}`);
      process.exit(1);
    }
    console.log(`SecureCRM running at http://localhost:${port}`);
  });
}

start();
