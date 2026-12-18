const jwt = require('jsonwebtoken');
const { AppError } = require('../middleware/errorHandler');

const COOKIE_NAME = 'token';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const UNIT_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

/**
 * Converts a duration string like "7d" or "12h" into milliseconds for cookie maxAge,
 * keeping cookie lifetime aligned with JWT_EXPIRES_IN.
 */
function parseExpiresInMs(expiresIn = '7d') {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn)) {
    return expiresIn * 1000;
  }

  const match = String(expiresIn).trim().match(/^(\d+)([smhd])$/i);
  if (!match) return SEVEN_DAYS_MS;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * UNIT_MS[unit];
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT_SECRET is not configured on the server', 500);
  }
  return secret;
}

function getExpiresIn() {
  return process.env.JWT_EXPIRES_IN || '7d';
}

function signAuthToken(userId) {
  return jwt.sign({ userId }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: getExpiresIn(),
  });
}

function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
  });
}

/**
 * Base cookie options shared when setting and clearing the auth cookie
 * so browsers reliably match and clear it on logout.
 * Cross-site HTTPS deployments (Vercel -> Render) require SameSite=None + Secure,
 * even if a host platform forgets to set NODE_ENV=production explicitly.
 */
function getAuthCookieOptions() {
  const isCrossSiteHttps =
    process.env.NODE_ENV === 'production' ||
    process.env.RENDER === 'true' ||
    (process.env.CLIENT_URL || '').trim().startsWith('https://');

  return {
    httpOnly: true,
    secure: isCrossSiteHttps,
    sameSite: isCrossSiteHttps ? 'none' : 'lax',
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: parseExpiresInMs(getExpiresIn()),
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, getAuthCookieOptions());
}

module.exports = {
  COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  getAuthCookieOptions,
  setAuthCookie,
  clearAuthCookie,
};
