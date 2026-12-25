const dns = require('dns');
const mongoose = require('mongoose');
const env = require('../../config/env');

async function connectMongoDB(customUri = null) {
  const uri = customUri || env.mongoUri;
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (uri && uri.startsWith('mongodb+srv://')) {
    try {
      dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (_) {
      // Ignore if environment forbids modifying DNS servers
    }
  }
  await mongoose.connect(uri, {
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 1,
    maxIdleTimeMS: 45000,
    connectTimeoutMS: 20000,
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
    heartbeatFrequencyMS: 15000,
    retryReads: true,
    retryWrites: true,
  });
  return mongoose.connection;
}

async function closeMongoDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectMongoDB, closeMongoDB };
