# Team Ownership & Contribution Matrix — AIML 2B (LG-3)

**Project:** College Event Ticketing and Check-in System  
**Section:** AIML 2B | **Learning Group:** LG-3  

## End-to-End Resource Ownership

| # | Team Member | Assigned Module | Routes & Controllers | Validation & Middleware | Database Layer (SQLite & MongoDB) | Key Features & Tests |
|---|---|---|---|---|---|---|
| 1 | **Gollagari Akash Reddy** | Authentication & User Management | `authRoutes.js`, `userRoutes.js`, `authController.js`, `userController.js` | `authValidator.js`, `authMiddleware.js`, `roleMiddleware.js` | `users` table + `User.js` Mongoose model + `userRepo` | Registration, login, bcrypt hashing, JWT issuance/expiry, RBAC, profile, role management |
| 2 | **Gongupally Spandana** | Clubs & Events + Poster Uploads | `clubRoutes.js`, `eventRoutes.js` (CRUD & poster), `clubController.js`, `eventController.js` | `clubValidator.js`, `eventValidator.js`, `uploadMiddleware.js` | `clubs` & `events` tables + `Club.js` & `Event.js` + `clubRepo`, `eventRepo` | Club CRUD, Event CRUD, organiser ownership checks, `fs/promises` poster upload + size/MIME/path safety |
| 3 | **Gopularam Architha** | Ticket Types & Registrations | `ticketTypeRoutes.js`, `registrationRoutes.js`, `ticketTypeController.js`, `registrationController.js` | `ticketTypeValidator.js`, `registrationValidator.js` | `ticket_types` & `registrations` tables + `TicketType.js` & `Registration.js` + `ticketRepo`, `registrationRepo` | Ticket type CRUD, unique ticket codes, real-time seat availability, duplicate & overbooking prevention (SQLite transactions + MongoDB atomic updates) |
| 4 | **Gunukuntla Srisanth Reddy** | Check-ins & Verification Workflow | `checkInRoutes.js`, `checkInController.js` | `checkInValidator.js` | `check_ins` table + `CheckIn.js` + `checkInRepo` | Ticket verification, event matching, registration status validation, duplicate check-in prevention, timestamps, stats |
| 5 | **Jayavarapu Navya Sree** | Event Query API, CSV Stream Export & Integration | `eventQueryController.js` (`GET /api/events`), `exportController.js` (`GET /api/events/:eventId/attendees/export`) | `eventQueryValidator.js`, `errorHandler.js`, `requestLogger.js` | SQLite JOIN aggregations + Mongoose `.cursor()` & query pipelines | Search, club/category/date filters, sorting, pagination, Readable + Transform + Writable CSV `pipeline()`, Postman collection, README |

## Collaborative Git Workflow Guidelines (For Genuine Individual Commits)

To satisfy the **8-mark Contribution Evidence** criterion without fabricating history:
1. Each member configures their own local Git identity (`git config user.name "..."` and `git config user.email "..."`).
2. Each member works on a dedicated feature branch per phase:
   - Phase 1: `feat/p1-auth-akash`, `feat/p1-clubs-events-spandana`, `feat/p1-tickets-reg-architha`, `feat/p1-checkins-srisanth`, `feat/p1-query-streams-navya`
   - Phase 2: `feat/p2-mongo-auth-akash`, `feat/p2-mongo-clubs-events-spandana`, `feat/p2-mongo-tickets-reg-architha`, `feat/p2-mongo-checkins-srisanth`, `feat/p2-mongo-query-streams-navya`
3. Each member reviews a teammate's Pull Request before merging to `main`.
4. Tag `v1-sqlite` after Phase 1 integration & tests pass, and `v2-mongodb` after Phase 2 integration & tests pass.
