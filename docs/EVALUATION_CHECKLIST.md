# Faculty Evaluation Checklist — AIML 2B LG-3

Status values: `Not started` | `In progress` | `Implemented` | `Tested` | `Verified`

| Criterion | Requirement | Implementation File(s) | Owner | Endpoint / Feature | Test Case | Status |
|---|---|---|---|---|---|---|
| C1 (12m) | Modular Express routers & controllers | `server/routes/*`, `server/controllers/*`, `server/app.js` | All Members | Modular REST architecture | `tests/run-sqlite-tests.js` & `tests/run-mongodb-tests.js` | Verified |
| C1 (12m) | >= 4 related SQLite tables with PK, FK, constraints | `server/database/sqlite/schema.sql` | All Members | 6 relational tables (`users`, `clubs`, `events`, `ticket_types`, `registrations`, `check_ins`) | SQLite schema init & FK constraint checks | Verified |
| C1 (12m) | Parameterized SQL queries only | `server/database/sqlite/repositories/*.js` | All Members | All SQLite queries use `?` placeholders | `tests/run-sqlite-tests.js` full CRUD suite | Verified |
| C1 (12m) | >= 2 SQLite JOIN endpoints | `eventRepo.js`, `registrationRepo.js`, `checkInRepo.js`, `clubRepo.js` | Navya / Architha / Srisanth / Spandana | `GET /api/events`, `GET /api/registrations`, `GET /api/check-ins/stats/:eventId`, `GET /api/clubs` | Verified joined fields (`clubName`, `ticketTypeName`, `attendeeName`) | Verified |
| C2 (12m) | Resource-based URLs, HTTP methods, status codes | `server/routes/*`, `server/utils/response.js` | All Members | 200, 201, 204, 400, 401, 403, 404, 409, 500 | `tests/run-sqlite-tests.js` & `tests/run-mongodb-tests.js` | Verified |
| C2 (12m) | Request validation on every write | `server/validators/*.js`, `validateMiddleware.js` | All Members | POST & PUT endpoints | Invalid payload & date range -> 400 tests | Verified |
| C3 (10m) | Register, Login, bcrypt, JWT + expiry + `.env` | `authController.js`, `authMiddleware.js`, `config/env.js` | Akash Reddy | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Valid login, duplicate 409, bad pass 401, expired JWT 401 | Verified |
| C4 (14m) | Role-based access control on all protected routes | `roleMiddleware.js` + route guards | Akash Reddy | `admin`, `organiser`, `attendee` | Cross-role 403 & unauthenticated 401 checks | Verified |
| C4 (14m) | Central error handler & error log file | `errorHandler.js`, `utils/logger.js` | Navya Sree | `server/logs/error.log`, `server/logs/access.log` | Verified non-empty log files written on disk | Verified |
| C4 (14m) | Event poster upload with `fs/promises` + async/await | `uploadMiddleware.js`, `eventController.js` | Spandana | `POST /api/events/:id/poster` | Valid PNG saved, >2MB rejected, `.txt` rejected | Verified |
| C5 (8m) | CSV export with Readable, Transform, Writable & `pipeline()` | `streams/attendeeCsvStream.js`, `exportController.js` | Navya Sree | `GET /api/events/:eventId/attendees/export` | Attendee CSV stream, empty event header, 403 for attendee | Verified |
| C6 (8m) | Mongoose schemas, validation, refs & `.populate()` | `server/models/*.js`, `server/database/mongodb/*` | All Members | All 6 MongoDB models | `tests/run-mongodb-tests.js` against MongoDB Atlas | Verified |
| C7 (10m) | `GET /api/events` search, filters, sort, pagination, JWT+RBAC | `eventQueryController.js`, `eventRepo.js` | Navya Sree | `GET /api/events?search=&club=&category=&startDate=&endDate=&sortBy=&order=&page=&limit=` | Combined filters, case-insensitive search, seatsLeft sort, pagination | Verified |
| C8 (6m) | Postman collection, README, endpoint ownership, Viva docs | `postman/*`, `README.md`, `docs/*`, `docs/viva/*` | Navya Sree & All | Full documentation, Postman collection & 5 Viva guides | Files created & validated against codebase | Verified |
