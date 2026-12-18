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

// Allow frontend origin and credentials so httpOnly JWT cookies work across ports in dev
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// Parse incoming JSON payloads and cookies
app.use(express.json());
app.use(cookieParser());

// API routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// 404 + central error handler (must stay registered after all routes)
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
