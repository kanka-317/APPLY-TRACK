const User = require('../models/User');
const {
  COOKIE_NAME,
  signAuthToken,
  verifyAuthToken,
  setAuthCookie,
  clearAuthCookie,
} = require('../config/jwt');
const { AppError } = require('../middleware/errorHandler');

/**
 * POST /api/auth/register
 * Creates a user account, relies on User pre-save hook to hash password,
 * and sets a signed JWT in an httpOnly cookie.
 */
async function register(req, res, next) {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists', 409));
  }

  const user = await User.create({ name, email, password });

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  return res.status(201).json({
    success: true,
    user,
  });
}

/**
 * POST /api/auth/login
 * Validates credentials against the stored bcrypt hash and issues a fresh cookie.
 */
async function login(req, res, next) {
  const { email, password } = req.body;

  // Password has select: false on the schema, so login explicitly opts in
  const user = await User.findOne({ email }).select('+password');
  const isPasswordValid = user ? await user.comparePassword(password) : false;

  // Keep the 401 error generic so callers cannot probe which emails exist
  if (!user || !isPasswordValid) {
    return next(new AppError('Invalid email or password', 401));
  }

  const token = signAuthToken(user._id);
  setAuthCookie(res, token);

  return res.status(200).json({
    success: true,
    user,
  });
}

/**
 * POST /api/auth/logout
 * Clears the httpOnly JWT cookie.
 */
function logout(_req, res) {
  clearAuthCookie(res);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

/**
 * GET /api/auth/me
 * Returns the authenticated user loaded by protect middleware.
 */
function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

/**
 * GET /api/auth/session
 * Checks the httpOnly cookie and returns { user: null } (200) when signed out
 * so initial browser page loads do not trigger 401 console errors.
 */
async function getSession(req, res) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(200).json({ success: true, user: null });
  }

  try {
    const decoded = verifyAuthToken(token);
    if (!decoded || typeof decoded.userId !== 'string') {
      clearAuthCookie(res);
      return res.status(200).json({ success: true, user: null });
    }

    const user = await User.findById(decoded.userId);
    if (!user) {
      clearAuthCookie(res);
      return res.status(200).json({ success: true, user: null });
    }

    return res.status(200).json({ success: true, user });
  } catch {
    clearAuthCookie(res);
    return res.status(200).json({ success: true, user: null });
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  getSession,
};
