// Runs the app on a temporary in-memory database, without Atlas.
// All data is lost when it stops. Usage: npm run demo
const { randomBytes } = require('crypto');
const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri('securecrm');
  process.env.JWT_SECRET = randomBytes(48).toString('hex');
  console.log('DEMO MODE: temporary database, nothing is saved.');
  require('../server');
})();
