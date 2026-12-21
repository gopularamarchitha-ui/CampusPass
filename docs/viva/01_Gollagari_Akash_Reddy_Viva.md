# Viva Preparation Guide — Gollagari Akash Reddy

**GitHub Branch:** `feat/akash-middleware-auth`  
**Assigned Area:** Middleware and Authentication

## 1. Module Overview
You own the security, authentication, logging, and centralized error-handling layers of CampusPass: password hashing (`bcrypt`), JWT issuance and verification (`jsonwebtoken`), role-based access control (`admin`, `organiser`, `attendee`), HTTP request logging (`access.log`), and centralized error handling (`error.log`).

## 2. Exact Files Owned
- `server/config/env.js`
- `server/controllers/authController.js`
- `server/middleware/authMiddleware.js`
- `server/middleware/roleMiddleware.js`
- `server/middleware/requestLogger.js`
- `server/middleware/errorHandler.js`
- `server/utils/AppError.js`
- `server/utils/logger.js`

## 3. Core Functionality & Key Code Explanations
- **Password Hashing (`authController.js`)**: Uses `bcrypt.hash(password, 10)` during registration and `bcrypt.compare(password, userWithHash.passwordHash)` during login so plain-text passwords are never stored.
- **JWT Issuance & Expiry (`authController.js`, `env.js`)**: `jwt.sign({ id, email, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })` creates signed tokens with secret and expiry read from `.env`.
- **Authentication Middleware (`authMiddleware.js`)**: Extracts `Bearer <token>`, verifies it with `jwt.verify()`, distinguishes `TokenExpiredError` (`401 Session expired`), and loads the live user record from the active repository (`SQLite` or `MongoDB`). Also exports `authenticate.optional` for mixed public/owner endpoints like `GET /api/events/:id`.
- **Role-Based Access Control (`roleMiddleware.js`)**: `authorize(...allowedRoles)` checks `req.user.role` and returns `403 Forbidden` when a user's role is not permitted.
- **Request & Error Logging (`requestLogger.js`, `errorHandler.js`, `logger.js`)**:
  - `morgan` writes structured HTTP request logs to `server/logs/access.log`.
  - `errorHandler` catches Multer errors, Mongoose `CastError`/`ValidationError`/`11000` duplicates, and SQLite constraint errors, logs full error context via `fs/promises` to `server/logs/error.log`, and returns consistent `{ success: false, message, errors? }` JSON.

## 4. Viva Q&A
1. **Why can't a student register themselves as `admin`?** `authController.register` enforces `safeRole = role === 'organiser' ? 'organiser' : 'attendee'`.
2. **How does `errorHandler` avoid crashing the app on async errors?** Every async controller wraps logic in `try/catch` and forwards errors via `next(err)` to `errorHandler`, which checks `res.headersSent` before sending the JSON error response.
3. **Why keep `JWT_SECRET` in `.env`?** Secrets stay out of source control and can be rotated per environment without changing code.

## 5. Live Modification Exercise
- Change `SALT_ROUNDS` or `JWT_EXPIRES_IN` in `.env`, or add a custom security field (e.g., `x-request-id`) to `logError` in `server/utils/logger.js`.
