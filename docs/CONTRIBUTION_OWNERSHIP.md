# Five-Member Work Distribution & File Ownership — CampusPass

**Project:** CampusPass — College Event Ticketing and Check-in System  
**Git Tags:** `v1-sqlite` (Phase 1) | `v2-mongodb` (Phase 2)

Every tracked source, configuration, test, and documentation file in the repository has **one primary owner** with zero duplicate assignments.

---

## 1. Gollagari Akash Reddy — Middleware and Authentication

**GitHub Branch:** `feat/akash-middleware-auth`

### Responsibilities
- Authentication middleware (`authenticate` and `authenticate.optional`)
- JWT authentication, signing, verification, and token expiry handling
- `bcrypt` password hashing and credential verification
- Role-based access control (`admin`, `organiser`, `attendee`)
- Request logging middleware (`morgan` -> `access.log`)
- Central error-handling middleware and error logging (`error.log`)

### Exact Assigned Files
- `server/config/env.js`
- `server/controllers/authController.js`
- `server/middleware/authMiddleware.js`
- `server/middleware/roleMiddleware.js`
- `server/middleware/requestLogger.js`
- `server/middleware/errorHandler.js`
- `server/utils/AppError.js`
- `server/utils/logger.js`
- `docs/viva/01_Gollagari_Akash_Reddy_Viva.md`

---

## 2. Gongupally Spandana — Database and Models

**GitHub Branch:** `feat/spandana-database-models`

### Responsibilities
- SQLite database connection, foreign-key enforcement, and transaction helper
- SQLite relational schema (6 tables with primary keys, foreign keys, constraints, and indexes)
- MongoDB connection setup
- Mongoose models and schema-level validation with references (`ObjectId` + `.populate()`)
- SQLite and MongoDB repository layers (parameterized SQL, JOIN queries, aggregation queries)
- Database seed scripts for both phases (`seed.js`) and phase selector (`repoFactory.js`)

### Exact Assigned Files
- `server/database/sqlite/connection.js`
- `server/database/sqlite/schema.sql`
- `server/database/sqlite/seed.js`
- `server/database/sqlite/repositories/index.js`
- `server/database/sqlite/repositories/userRepo.js`
- `server/database/sqlite/repositories/clubRepo.js`
- `server/database/sqlite/repositories/eventRepo.js`
- `server/database/sqlite/repositories/ticketTypeRepo.js`
- `server/database/sqlite/repositories/registrationRepo.js`
- `server/database/sqlite/repositories/checkInRepo.js`
- `server/database/mongodb/connection.js`
- `server/database/mongodb/seed.js`
- `server/database/mongodb/repositories/index.js`
- `server/database/mongodb/repositories/userRepo.js`
- `server/database/mongodb/repositories/clubRepo.js`
- `server/database/mongodb/repositories/eventRepo.js`
- `server/database/mongodb/repositories/ticketTypeRepo.js`
- `server/database/mongodb/repositories/registrationRepo.js`
- `server/database/mongodb/repositories/checkInRepo.js`
- `server/models/User.js`
- `server/models/Club.js`
- `server/models/Event.js`
- `server/models/TicketType.js`
- `server/models/Registration.js`
- `server/models/CheckIn.js`
- `server/services/repoFactory.js`
- `docs/ARCHITECTURE.md`
- `docs/viva/02_Gongupally_Spandana_Viva.md`

---

## 3. Gopularam Architha — Controllers and Business Logic

**GitHub Branch:** `feat/architha-controllers-logic`

### Responsibilities
- All resource controllers (except `authController.js`)
- User management and system stats controller logic
- Club and event CRUD operations and organiser ownership enforcement
- Ticket type CRUD, seat availability, duplicate prevention, and booking logic
- Check-in verification logic, duplicate check-in prevention, and check-in statistics
- Event search, filtering, sorting, and pagination controller logic
- CSV export controller and consistent JSON response / ticket code helpers

### Exact Assigned Files
- `server/controllers/userController.js`
- `server/controllers/clubController.js`
- `server/controllers/eventController.js`
- `server/controllers/ticketTypeController.js`
- `server/controllers/registrationController.js`
- `server/controllers/checkInController.js`
- `server/controllers/eventQueryController.js`
- `server/controllers/exportController.js`
- `server/utils/response.js`
- `server/utils/ticketCode.js`
- `server/utils/ticketQr.js`
- `server/utils/ticketPdf.js`
- `docs/viva/03_Gopularam_Architha_Viva.md`

---

## 4. Gunukuntla Srisanth Reddy — Validation

**GitHub Branch:** `feat/srisanth-validation`

### Responsibilities
- Validation middleware (`validateRequest`) formatting `400 Bad Request` field errors
- User registration, login, profile, and role-update validation
- Club create and update validation
- Event create and update validation (including `registrationDeadline <= eventDate`)
- Ticket type create and update validation
- Registration create and update validation
- Check-in create and update validation
- `GET /api/events` query parameter validation (`search`, `startDate`/`endDate`, `sortBy`, `order`, `page`, `limit`)

### Exact Assigned Files
- `server/middleware/validateMiddleware.js`
- `server/validators/authValidator.js`
- `server/validators/clubValidator.js`
- `server/validators/eventValidator.js`
- `server/validators/ticketTypeValidator.js`
- `server/validators/registrationValidator.js`
- `server/validators/checkInValidator.js`
- `server/validators/eventQueryValidator.js`
- `docs/viva/04_Gunukuntla_Srisanth_Reddy_Viva.md`

---

## 5. Jayavarapu Navya Sree — Routes, Frontend and Integration

**GitHub Branch:** `feat/navya-routes-frontend`

### Responsibilities
- All Express route definitions connecting validators, middleware, and controllers
- Express application setup (`server/app.js`) and server bootstrap (`server/server.js`)
- CSV streaming implementation (`Readable` + `Transform` + `pipeline()`)
- Poster upload integration (`multer` + `fs/promises` + magic-byte & path safety)
- Complete React + Vite light-themed frontend (`client/`) and Axios API integration
- Automated integration test suites (`tests/`), Postman collection (`postman/`), sample data, and project documentation

### Exact Assigned Files
- `server/routes/authRoutes.js`
- `server/routes/userRoutes.js`
- `server/routes/clubRoutes.js`
- `server/routes/eventRoutes.js`
- `server/routes/ticketTypeRoutes.js`
- `server/routes/registrationRoutes.js`
- `server/routes/checkInRoutes.js`
- `server/middleware/uploadMiddleware.js`
- `server/streams/attendeeCsvStream.js`
- `server/utils/emailService.js`
- `server/app.js`
- `server/server.js`
- `server/package.json`
- `server/package-lock.json`
- `server/logs/.gitkeep`
- `server/uploads/posters/.gitkeep`
- `client/index.html`
- `client/package.json`
- `client/package-lock.json`
- `client/vite.config.js`
- `client/src/main.jsx`
- `client/src/App.jsx`
- `client/src/styles/theme.css`
- `client/src/services/api.js`
- `client/src/context/AuthContext.jsx`
- `client/src/layouts/PublicLayout.jsx`
- `client/src/layouts/DashboardLayout.jsx`
- `client/src/components/AlertBanner.jsx`
- `client/src/components/EventCard.jsx`
- `client/src/components/Footer.jsx`
- `client/src/components/GoogleSignInButton.jsx`
- `client/src/components/PosterCard3D.jsx`
- `client/src/components/PosterGallery3D.jsx`
- `client/public/images/poster-tech-fest.jpg`
- `client/public/images/poster-cultural-fest.jpg`
- `client/public/images/poster-workshop-hackathon.jpg`
- `client/src/components/LoadingSkeleton.jsx`
- `client/src/components/LoadingSpinner.jsx`
- `client/src/components/MotionPrimitives.jsx`
- `client/src/components/Navbar.jsx`
- `client/src/components/ProtectedRoute.jsx`
- `client/src/components/StatusBadge.jsx`
- `client/src/components/TicketQrSvg.jsx`
- `client/src/pages/LandingPage.jsx`
- `client/src/pages/LoginPage.jsx`
- `client/src/pages/RegisterPage.jsx`
- `client/src/pages/EventsPage.jsx`
- `client/src/pages/EventDetailsPage.jsx`
- `client/src/pages/AdminDashboard.jsx`
- `client/src/pages/OrganiserDashboard.jsx`
- `client/src/pages/AttendeeDashboard.jsx`
- `client/src/pages/CheckInPage.jsx`
- `client/src/pages/ProfilePage.jsx`
- `postman/College_Event_Ticketing.postman_collection.json`
- `postman/College_Event_Ticketing.postman_environment.json`
- `tests/run-sqlite-tests.js`
- `tests/run-mongodb-tests.js`
- `sample-data/sample-attendees.csv`
- `sample-data/sample-poster.png`
- `docs/CONTRIBUTION_OWNERSHIP.md`
- `docs/EVALUATION_CHECKLIST.md`
- `docs/viva/05_Jayavarapu_Navya_Sree_Viva.md`
- `.env.example`
- `.gitignore`
- `README.md`

---

## GitHub Contribution Workflow

1. Each member configures their own local Git identity (`git config user.name` and `git config user.email`) before making commits.
2. Each member creates and works on their assigned branch:
   - `feat/akash-middleware-auth`
   - `feat/spandana-database-models`
   - `feat/architha-controllers-logic`
   - `feat/srisanth-validation`
   - `feat/navya-routes-frontend`
3. Members open Pull Requests into `main` for peer review across both Phase 1 (`v1-sqlite`) and Phase 2 (`v2-mongodb`).
