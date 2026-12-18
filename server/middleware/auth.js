const User = require('../models/User');
const { COOKIE_NAME, verifyAuthToken } = require('../config/jwt');
const { AppError } = require('./errorHandler');

/**
 * Protects private routes by verifying the JWT stored in the httpOnly auth cookie.
 * Attaches the authenticated User document to req.user.
 */
async function protect(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  // Invalid or expired tokens throw JsonWebTokenError / TokenExpiredError,
  // which Express 5 forwards to errorHandler (mapped to 401).
  const decoded = verifyAuthToken(token);
  if (!decoded || typeof decoded.userId !== 'string') {
    return next(new AppError('Invalid or expired authentication token', 401));
  }

  const user = await User.findById(decoded.userId);
  if (!user) {
    return next(new AppError('Authenticated user no longer exists.', 401));
  }

  req.user = user;
  return next();
}

module.exports = {
  protect,
};
