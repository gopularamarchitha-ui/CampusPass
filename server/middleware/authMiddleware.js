/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 * Middleware to verify JWT tokens and attach the authenticated user to req.user.
 */
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { getRepos } = require('../services/repoFactory');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required. Please provide a Bearer token.', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token is missing.', 401));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtSecret);
    } catch (jwtErr) {
      if (jwtErr.name === 'TokenExpiredError') {
        return next(new AppError('Session expired. Please log in again.', 401));
      }
      return next(new AppError('Invalid authentication token.', 401));
    }

    const repos = getRepos();
    const user = await repos.users.findById(decoded.id);
    if (!user) {
      return next(new AppError('Account associated with this token no longer exists.', 401));
    }

    req.user = {
      id: String(user.id),
      name: user.name,
      email: user.email,
      role: user.role,
      studentId: user.studentId || null,
      department: user.department || null,
    };

    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }
  return authenticate(req, res, next);
}

authenticate.optional = optionalAuthenticate;
module.exports = authenticate;
// Verified JWT authentication middleware
