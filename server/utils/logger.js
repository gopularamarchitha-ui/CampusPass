const fs = require('fs/promises');
const path = require('path');
const env = require('../config/env');

const accessLogPath = path.join(env.logsDir, 'access.log');
const errorLogPath = path.join(env.logsDir, 'error.log');

async function ensureLogsDir() {
  await fs.mkdir(env.logsDir, { recursive: true });
}

async function logAccess(line) {
  try {
    await ensureLogsDir();
    await fs.appendFile(accessLogPath, `${line.trim()}\n`, 'utf8');
  } catch (err) {
    console.error('Failed to write access log:', err.message);
  }
}

async function logError(err, req = null) {
  try {
    await ensureLogsDir();
    const entry = {
      timestamp: new Date().toISOString(),
      statusCode: err.statusCode || 500,
      message: err.message,
      method: req ? req.method : 'SYSTEM',
      url: req ? req.originalUrl : 'N/A',
      userId: req && req.user ? req.user.id : null,
      stack: err.stack,
    };
    await fs.appendFile(errorLogPath, `${JSON.stringify(entry)}\n`, 'utf8');
  } catch (writeErr) {
    console.error('Failed to write error log:', writeErr.message);
  }
}

module.exports = { logAccess, logError, accessLogPath, errorLogPath };
