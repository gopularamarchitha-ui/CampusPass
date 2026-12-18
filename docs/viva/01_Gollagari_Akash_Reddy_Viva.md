# Viva Preparation Guide — Gollagari Akash Reddy

**Section:** AIML 2B | **Learning Group:** LG-3  
**Owned Module:** Authentication & User Management

## 1. Module Overview
You own user identity, password security, JWT authentication, role-based access control (RBAC), user profile management, and admin user/role administration across both SQLite (Phase 1) and MongoDB (Phase 2).

## 2. Files Owned
- Routes: `server/routes/authRoutes.js`, `server/routes/userRoutes.js`
- Controllers: `server/controllers/authController.js`, `server/controllers/userController.js`
- Middleware: `server/middleware/authMiddleware.js`, `server/middleware/roleMiddleware.js`
- Validators: `server/validators/authValidator.js`
- Phase 1 SQLite: `server/database/sqlite/schema.sql` (`users` table), `server/database/sqlite/repositories/userRepo.js`
- Phase 2 MongoDB: `server/models/User.js`, `server/database/mongodb/repositories/userRepo.js`

## 3. Endpoints Owned
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register attendee or organiser (hashes password with bcrypt) |
| POST | `/api/auth/login` | Public | Verify credentials and issue JWT |
| GET | `/api/auth/me` | Authenticated | Fetch current user profile |
| PUT | `/api/auth/profile` | Authenticated | Update name, studentId, department |
| GET | `/api/users` | Admin | List all users |
| GET | `/api/users/:id` | Admin or Self | View user details |
| PUT | `/api/users/:id/role` | Admin | Update user role (`admin`, `organiser`, `attendee`) |
| GET | `/api/users/stats/overview` | Admin | System counts overview |

## 4. Database & Validation Design
- **SQLite (`users`)**: `id` PK, `email` UNIQUE, `password_hash` NOT NULL, `role` CHECK (`role IN ('admin', 'organiser', 'attendee')`). Parameterized `?` SQL queries prevent SQL injection.
- **MongoDB (`User`)**: Regex email validation, `select: false` on `passwordHash` so hashes are never returned accidentally, `enum` validation on `role`.
- **Validation (`authValidator.js`)**: Valid email normalization, password minimum 6 characters, self-registration restricted to `attendee` or `organiser` (never `admin`!).

## 5. Key Code Explanations
- `bcrypt.hash(password, 10)` salts and hashes passwords before saving.
- `jwt.sign({ id, email, role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn })` issues signed tokens using `.env` secrets.
- `authenticate` checks `Authorization: Bearer <token>`, verifies signature & expiry, and confirms the user still exists in the active DB.
- `authorize(...allowedRoles)` checks `req.user.role` and throws `403 Forbidden` if unauthorized.

## 6. Viva Q&A
1. **Why can't a user register themselves as `admin`?** `authValidator.js` restricts `role` to `['attendee', 'organiser']`, and `authController.register` explicitly sanitizes `safeRole`. Only an existing Admin can promote roles via `PUT /api/users/:id/role`.
2. **What happens if a JWT expires?** `jwt.verify()` throws `TokenExpiredError`, which `authMiddleware` catches and maps to `401 Session expired. Please log in again.`
3. **Why `select: false` on `passwordHash` in Mongoose?** So normal queries never leak password hashes; only `findByEmailWithPassword` uses `.select('+passwordHash')` during login.

## 7. Live Modification Exercise
- *Task*: Change minimum password length in `server/validators/authValidator.js` from `6` to `8` characters and require a number, or add a `phone` field to `PUT /api/auth/profile`.
