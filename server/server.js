const env = require('./config/env');
const app = require('./app');
const { connectSQLite } = require('./database/sqlite/connection');
const { setActivePhase } = require('./services/repoFactory');
const { logSmtpStartupStatus } = require('./utils/emailService');

async function startServer() {
  try {
    setActivePhase(env.dbPhase);

    if (env.dbPhase === 'mongodb') {
      const { connectMongoDB } = require('./database/mongodb/connection');
      await connectMongoDB();
      console.log('[DB] Connected to MongoDB (Phase 2)');
    } else {
      await connectSQLite();
      console.log(`[DB] Connected to SQLite at ${env.sqliteDbPath} (Phase 1)`);
    }

    logSmtpStartupStatus();

    app.listen(env.port, () => {
      console.log(`[Server] Running on http://localhost:${env.port} | Phase: ${env.dbPhase}`);
    });
  } catch (err) {
    console.error('[Startup Error]', err);
    process.exit(1);
  }
}

startServer();
