const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const healthRoutes = require('./routes/healthRoutes');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Security headers via Helmet
app.use(helmet());

// Allow frontend origin and credentials; require explicit CLIENT_URL in production
const allowedOrigin =
  process.env.CLIENT_URL ||
  (process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173');

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);

// Parse incoming JSON payloads (capped to limit oversized request bodies) and cookies
app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());

// API routes
app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'applytrack-api',
    message: 'ApplyTrack API is running',
    health: '/api/health',
  });
});
app.get('/favicon.ico', (_req, res) => res.status(204).end());

app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// 404 + central error handler (must stay registered after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
