const dns = require('dns');
const mongoose = require('mongoose');

/**
 * Connects Mongoose to MongoDB using the provided connection URI.
 * Throws early if MONGO_URI is missing so misconfiguration fails loudly on startup.
 */
async function connectDB(mongoUri) {
  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined in environment variables.');
  }

  // On Windows, Node's c-ares resolver can report only 127.0.0.1 even when the OS
  // uses an active resolver, causing mongodb+srv:// SRV lookups to fail with ECONNREFUSED.
  const servers = dns.getServers();
  const onlyLoopbackDns =
    servers.length > 0 && servers.every((s) => s === '127.0.0.1' || s === '::1');
  if (mongoUri.startsWith('mongodb+srv://') && onlyLoopbackDns) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}

module.exports = connectDB;
