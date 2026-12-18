const fs = require('fs');
const os = require('os');
const path = require('path');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

/**
 * Resolves an installed MongoDB binary if available (needed on Windows machines
 * where Application Control blocks downloaded executables in node_modules/.cache).
 * Falls back to MongoMemoryServer's managed binary on CI/macOS/Linux.
 */
function findSystemMongod() {
  if (process.env.MONGOMS_SYSTEM_BINARY && fs.existsSync(process.env.MONGOMS_SYSTEM_BINARY)) {
    return process.env.MONGOMS_SYSTEM_BINARY;
  }

  if (process.platform === 'win32') {
    const serverRoot = 'C:\\Program Files\\MongoDB\\Server';
    if (fs.existsSync(serverRoot)) {
      const versions = fs.readdirSync(serverRoot).sort().reverse();
      for (const ver of versions) {
        const candidate = path.join(serverRoot, ver, 'bin', 'mongod.exe');
        if (fs.existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }

  return null;
}

beforeAll(async () => {
  // Force isolated test env vars so Jest never touches production/Atlas DB or requires .env
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'jest-in-memory-test-secret-key';
  process.env.JWT_EXPIRES_IN = '1d';

  const systemBinary = findSystemMongod();
  mongoServer = await MongoMemoryServer.create(
    systemBinary ? { binary: { systemBinary } } : undefined
  );

  // Supply runtimeAdapters.os explicitly so MongoDB Node driver v7 avoids dynamic
  // import('os'), which Jest blocks unless --experimental-vm-modules is enabled.
  await mongoose.connect(mongoServer.getUri(), {
    runtimeAdapters: { os },
  });
});

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) return;
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
