const { AppError } = require('./errorHandler');

/**
 * Lightweight fixed-window in-memory rate limiter for sensitive auth endpoints.
 * Skipped in NODE_ENV=test unless forceEnable is true for rate-limit tests.
 */
function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 20,
  message = 'Too many attempts. Please try again later.',
  forceEnable = false,
} = {}) {
  const hits = new Map();

  return (req, res, next) => {
    if (!forceEnable && process.env.NODE_ENV === 'test') {
      return next();
    }

    const now = Date.now();
    const key = req.ip || 'unknown';
    const entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      // Prevent unbounded map growth during long uptime
      if (hits.size > 5000) {
        for (const [storedKey, storedVal] of hits) {
          if (now >= storedVal.resetAt) hits.delete(storedKey);
        }
      }
      return next();
    }

    if (entry.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return next(new AppError(message, 429));
    }

    entry.count += 1;
    return next();
  };
}

module.exports = { createRateLimiter };
