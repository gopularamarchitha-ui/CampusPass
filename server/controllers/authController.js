/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 */
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

const SALT_ROUNDS = 10;
let googleClient = null;

function getGoogleClient() {
  if (!googleClient && env.googleClientId) {
    googleClient = new OAuth2Client(env.googleClientId);
  }
  return googleClient;
}

function signToken(user) {
  return jwt.sign(
    { id: String(user.id), email: user.email, role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, role = 'attendee', studentId, department } = req.body;
    const repos = getRepos();

    const existing = await repos.users.findByEmailWithPassword(email);
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const safeRole = role === 'organiser' ? 'organiser' : 'attendee';
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await repos.users.create({
      name,
      email,
      passwordHash,
      role: safeRole,
      studentId: studentId || null,
      department: department || null,
    });

    const token = signToken(user);
    return sendSuccess(res, 201, 'Registration successful.', { user, token });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const repos = getRepos();

    const userWithHash = await repos.users.findByEmailWithPassword(email);
    if (!userWithHash) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const isMatch = await bcrypt.compare(password, userWithHash.passwordHash);
    if (!isMatch) {
      return next(new AppError('Invalid email or password.', 401));
    }

    const { passwordHash, ...safeUser } = userWithHash;
    const token = signToken(safeUser);
    return sendSuccess(res, 200, 'Login successful.', { user: safeUser, token });
  } catch (err) {
    return next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const repos = getRepos();
    const user = await repos.users.findById(req.user.id);
    if (!user) {
      return next(new AppError('User profile not found.', 404));
    }
    return sendSuccess(res, 200, 'Current user profile fetched.', { user });
  } catch (err) {
    return next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, studentId, department } = req.body;
    const repos = getRepos();
    const updated = await repos.users.updateProfile(req.user.id, { name, studentId, department });
    if (!updated) {
      return next(new AppError('User not found.', 404));
    }
    return sendSuccess(res, 200, 'Profile updated successfully.', { user: updated });
  } catch (err) {
    return next(err);
  }
}

async function getGoogleConfig(req, res) {
  return sendSuccess(res, 200, 'Google Sign-In configuration fetched.', {
    enabled: Boolean(env.googleClientId),
    clientId: env.googleClientId || null,
  });
}

async function googleAuth(req, res, next) {
  try {
    if (!env.googleClientId) {
      return next(
        new AppError(
          'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID to .env and restart the server.',
          503
        )
      );
    }

    const { credential, role = 'attendee' } = req.body;
    const client = getGoogleClient();

    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: env.googleClientId,
      });
      payload = ticket.getPayload();
    } catch {
      return next(new AppError('Invalid or expired Google Sign-In token.', 401));
    }

    if (!payload || !payload.email || !payload.email_verified) {
      return next(new AppError('Google account email is missing or not verified.', 400));
    }

    const repos = getRepos();
    const existingWithHash = await repos.users.findByEmailWithPassword(payload.email);

    if (existingWithHash) {
      const { passwordHash, ...safeUser } = existingWithHash;
      const token = signToken(safeUser);
      return sendSuccess(res, 200, 'Signed in with Google successfully.', { user: safeUser, token });
    }

    const safeRole = role === 'organiser' ? 'organiser' : 'attendee';
    const randomPassword = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(randomPassword, SALT_ROUNDS);

    const user = await repos.users.create({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email,
      passwordHash,
      role: safeRole,
    });

    const token = signToken(user);
    return sendSuccess(res, 201, 'Account created and signed in with Google.', { user, token });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, getMe, updateProfile, getGoogleConfig, googleAuth };
