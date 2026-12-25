const fs = require('fs/promises');
const path = require('path');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const env = require('../../config/env');

let dbInstance = null;
let txQueue = Promise.resolve();

async function connectSQLite(customDbPath = null) {
  if (dbInstance && !customDbPath) {
    return dbInstance;
  }

  const targetPath = customDbPath || env.sqliteDbPath;
  await fs.mkdir(path.dirname(targetPath), { recursive: true });

  const db = await open({
    filename: targetPath,
    driver: sqlite3.Database,
  });

  await db.exec('PRAGMA foreign_keys = ON;');
  await db.exec('PRAGMA journal_mode = WAL;');
  await db.exec('PRAGMA busy_timeout = 5000;');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await db.exec(schemaSql);

  dbInstance = db;
  return dbInstance;
}

/**
 * Serialize SQLite transactions on the shared connection to prevent nested-transaction errors
 * under concurrent async requests while guaranteeing atomic capacity checks.
 */
function withSQLiteTransaction(fn) {
  const run = txQueue.then(async () => {
    const db = getSQLiteDb();
    await db.exec('BEGIN IMMEDIATE;');
    try {
      const result = await fn(db);
      await db.exec('COMMIT;');
      return result;
    } catch (err) {
      await db.exec('ROLLBACK;').catch(() => {});
      throw err;
    }
  });
  txQueue = run.catch(() => {});
  return run;
}

function getSQLiteDb() {
  if (!dbInstance) {
    throw new Error('SQLite database has not been initialized. Call connectSQLite() first.');
  }
  return dbInstance;
}

async function closeSQLite() {
  if (dbInstance) {
    await dbInstance.close();
    dbInstance = null;
  }
}

module.exports = { connectSQLite, getSQLiteDb, closeSQLite, withSQLiteTransaction };
