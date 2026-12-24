// Module 1: Database & Configuration
// Opens the connection between the application and MongoDB Atlas.
const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGO_URI;

  // Without a connection string the app cannot work, so stop with a clear message.
  if (!uri) {
    console.error('MONGO_URI is missing. Add it to the .env file.');
    process.exit(1);
  }

  try {
    // Mongoose opens a pool of connections that every model then shares.
    // If Atlas cannot be reached within 10 seconds, the attempt fails.
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`MongoDB connected: ${mongoose.connection.name}`);
  } catch (err) {
    // Only the error message is logged, never the connection string.
    console.error(`MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;
