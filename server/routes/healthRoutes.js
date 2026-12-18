const express = require('express');
const mongoose = require('mongoose');

const router = express.Router();

// Map Mongoose's numeric readyState codes to human-readable status strings
const DB_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * GET /api/health
 * Reports API uptime and current MongoDB connection state.
 */
router.get('/', (req, res) => {
  const readyState = mongoose.connection.readyState;

  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'applytrack-api',
    database: DB_STATES[readyState] || 'unknown',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
