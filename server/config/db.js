const mongoose = require('mongoose');
const { config, validateRequiredEnv } = require('./env');

async function connectDB(uriOverride) {
  const uri = uriOverride || config.mongodbUri;
  if (!uri) {
    validateRequiredEnv(['mongodbUri']);
  }

  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
