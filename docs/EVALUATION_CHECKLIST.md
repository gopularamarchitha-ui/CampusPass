# Faculty Evaluation Checklist — AIML 2B LG-3

Status values: `Not started` | `In progress` | `Implemented` | `Tested` | `Verified`

| Criterion | Requirement | Implementation File(s) | Owner | Endpoint / Feature | Test Case | Status |
|---|---|---|---|---|---|---|
| C1 (12m) | Modular Express routers & controllers | `server/routes/*`, `server/controllers/*`, `server/app.js` | All Members | Modular REST architecture | Server boot & route resolution | In progress |
| C1 (12m) | >= 4 related SQLite tables with PK, FK, constraints | `server/database/sqlite/schema.sql` | All Members | 6 relational tables (`users`, `clubs`, `events`, `ticket_types`, `registrations`, `check_ins`) | SQLite schema creation & FK enforcement | Not started |
| C1 (12m) | Parameterized SQL queries only | `server/database/sqlite/repositories/*.js` | All Members | All SQLite queries use `?` placeholders | SQL injection safety & CRUD tests | Not started |
| C1 (12m) | >= 2 SQLite JOIN endpoints | `eventRepo.js`, `registrationRepo.js`, `checkInRepo.js` | Navya / Architha / Srisanth | `GET /api/events`, `GET /api/registrations`, `GET /api/check-ins/stats/:eventId` | JOIN response field verification | Not started |
| C2 (12m) | Resource-based URLs, HTTP methods, status codes | `server/routes/*`, `server/utils/response.js` | All Members | 200, 201, 204, 400, 401, 403, 404, 409, 500 | Postman & automated test assertions | Not started |
| C2 (12m) | Request validation on every write | `server/validators/*.js`, `validateMiddleware.js` | All Members | POST & PUT endpoints | Invalid body -> 400 test cases | Not started |
| C3 (10m) | Register, Login, bcrypt, JWT + expiry + `.env` | `authController.js`, `authMiddleware.js`, `config/env.js` | Akash Reddy | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Auth success/failure/expired token tests | Not started |
| C4 (14m) | Role-based access control on all protected routes | `roleMiddleware.js` + route guards | Akash Reddy | `admin`, `organiser`, `attendee` | Forbidden (403) & Unauth (401) tests | Not started |
| C4 (14m) | Central error handler & error log file | `errorHandler.js`, `utils/logger.js` | Navya Sree | `server/logs/error.log`, `server/logs/access.log` | Verify error log creation on error | Not started |
| C4 (14m) | Event poster upload with `fs/promises` + async/await | `uploadMiddleware.js`, `eventController.js` | Spandana | `POST /api/events/:id/poster` | Valid image, >2MB reject, invalid MIME reject | Not started |
| C5 (8m) | CSV export with Readable, Transform, Writable & `pipeline()` | `streams/attendeeCsvStream.js`, `exportController.js` | Navya Sree | `GET /api/events/:eventId/attendees/export` | Export attendees, empty event, stream error | Not started |
| C6 (8m) | Mongoose schemas, validation, refs & `.populate()` | `server/models/*.js`, `server/database/mongodb/*` | All Members | All 6 MongoDB models | Schema validation & populate tests | Not started |
| C7 (10m) | `GET /api/events` search, filters, sort, pagination, JWT+RBAC | `eventQueryController.js`, `eventRepo.js` | Navya Sree | `GET /api/events?search=&club=&category=&startDate=&endDate=&sortBy=&order=&page=&limit=` | Combined query, invalid params, auth tests | Not started |
| C8 (6m) | Postman collection, README, endpoint ownership, Viva docs | `postman/`, `README.md`, `docs/` | Navya Sree & All | Full documentation & Postman tests | Collection import & test execution | Not started |
