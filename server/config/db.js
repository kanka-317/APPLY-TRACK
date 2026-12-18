const mongoose = require('mongoose');

/**
 * Connects Mongoose to MongoDB using the provided connection URI.
 * Throws early if MONGO_URI is missing so misconfiguration fails loudly on startup.
 */
async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

module.exports = connectDB;
