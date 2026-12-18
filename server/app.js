const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const AppError = require('./utils/AppError');
const { sendSuccess } = require('./utils/response');
const { getActivePhase } = require('./services/repoFactory');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const clubRoutes = require('./routes/clubRoutes');
const eventRoutes = require('./routes/eventRoutes');
const ticketTypeRoutes = require('./routes/ticketTypeRoutes');
const registrationRoutes = require('./routes/registrationRoutes');
const checkInRoutes = require('./routes/checkInRoutes');

const app = express();

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(requestLogger);

// Serve uploaded event posters statically
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  return sendSuccess(res, 200, 'College Event Ticketing API is running.', {
    status: 'ok',
    phase: getActivePhase(),
    project: 'AIML 2B LG-3 College Event Ticketing and Check-in',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/ticket-types', ticketTypeRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/check-ins', checkInRoutes);

app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
});

app.use(errorHandler);

module.exports = app;
