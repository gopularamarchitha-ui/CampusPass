const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const smtpHost = (process.env.SMTP_HOST || '').trim();
const rawSmtpPass = (process.env.SMTP_PASS || '').trim();
const smtpPass = smtpHost.toLowerCase().includes('gmail')
  ? rawSmtpPass.replace(/\s+/g, '')
  : rawSmtpPass;

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173',
  dbPhase: (process.env.DB_PHASE || 'sqlite').toLowerCase(),
  sqliteDbPath: path.resolve(__dirname, '..', process.env.SQLITE_DB_PATH || './database/sqlite/college_events.db'),
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/college_event_ticketing',
  jwtSecret: process.env.JWT_SECRET || 'dev_fallback_secret_change_in_production_env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  maxPosterSizeMb: Number(process.env.MAX_POSTER_SIZE_MB) || 2,
  uploadDir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || './uploads/posters'),
  logsDir: path.resolve(__dirname, '../logs'),
  smtpHost,
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true',
  smtpUser: (process.env.SMTP_USER || '').trim(),
  smtpPass,
  smtpFrom: (process.env.SMTP_FROM || '').trim(),
  brevoApiKey: (process.env.BREVO_API_KEY || '').trim(),
  useEtherealTest: String(process.env.USE_ETHEREAL_TEST || 'false').toLowerCase() === 'true',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
};

if (!process.env.JWT_SECRET && env.nodeEnv === 'production') {
  throw new Error('JWT_SECRET must be defined in .env when NODE_ENV=production');
}

module.exports = env;
