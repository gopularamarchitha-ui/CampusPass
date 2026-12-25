# CampusPass — College Event Ticketing and Check-in System

A full-stack college event ticketing, registration, and gate check-in platform where clubs publish events, students reserve limited seats with unique ticket codes, and authorised staff verify check-ins. Built across **two complete, independent, and demonstrable database phases**: **Phase 1 (SQLite)** and **Phase 2 (MongoDB / Mongoose)**.

---

## Team Members & Five-Layer Work Distribution

| # | Team Member | Assigned Area | GitHub Branch | Primary Ownership |
|---|---|---|---|---|
| 1 | **Gollagari Akash Reddy** | Middleware & Authentication | `feat/akash-middleware-auth` | `authMiddleware.js`, `roleMiddleware.js`, `requestLogger.js`, `errorHandler.js`, `authController.js`, `env.js`, `AppError.js`, `logger.js` |
| 2 | **Gongupally Spandana** | Database & Models | `feat/spandana-database-models` | SQLite connection/schema/repos/seed, MongoDB connection/seed/repos, all 6 Mongoose models, `repoFactory.js`, `ARCHITECTURE.md` |
| 3 | **Gopularam Architha** | Controllers & Business Logic | `feat/architha-controllers-logic` | All resource controllers (`user`, `club`, `event`, `ticketType`, `registration`, `checkIn`, `eventQuery`, `export`), `response.js`, `ticketCode.js` |
| 4 | **Gunukuntla Srisanth Reddy** | Validation | `feat/srisanth-validation` | `validateMiddleware.js` and all 7 `express-validator` files (`auth`, `club`, `event`, `ticketType`, `registration`, `checkIn`, `eventQuery`) |
| 5 | **Jayavarapu Navya Sree** | Routes, Frontend & Integration | `feat/navya-routes-frontend` | All 7 Express route files, `app.js`, `server.js`, `uploadMiddleware.js`, `attendeeCsvStream.js`, React + Vite `client/`, `postman/`, `tests/`, `README.md` |

For the complete file-by-file ownership mapping, see [`docs/CONTRIBUTION_OWNERSHIP.md`](docs/CONTRIBUTION_OWNERSHIP.md).

---

## Features

- **Role-Based Access Control (RBAC)**: Strictly enforces `admin`, `organiser`, and `attendee` permissions on every backend route.
- **Dual Database Support**: Switch seamlessly between **Phase 1 (SQLite)** (`DB_PHASE=sqlite`) and **Phase 2 (MongoDB)** (`DB_PHASE=mongodb`) without losing either phase.
- **Atomic Seat Reservation**: Uses serialized `BEGIN IMMEDIATE` transactions in SQLite and conditional atomic `$expr` updates in MongoDB so concurrent bookings never exceed ticket capacity.
- **Real File Handling (`fs/promises`)**: Uploads event posters (JPEG/PNG/WEBP, max 2 MB) with MIME, extension, magic-byte, and path-traversal checks.
- **Streaming CSV Export (`pipeline()`)**: Streams event attendees in batches using custom `Readable` + `CsvRowTransform` (`Transform`) -> HTTP `Writable` response without loading all records into memory.
- **Advanced Event Query API**: Protected `GET /api/events` supporting case-insensitive `search`, `club`, `category`, `startDate`, `endDate`, `sortBy` (`date` / `seatsLeft`), `order`, and pagination.
- **Light-Themed React + Vite UI**: Responsive white and soft-blue interface with Framer Motion animations, QR-style digital passes, Admin/Organiser/Attendee dashboards, and Gate Check-in page.

---

## Technology Stack

- **Backend**: Node.js, Express.js, REST API, `express-validator`, `morgan`, `helmet`, `cors`
- **Phase 1 Database**: SQLite (`sqlite`, `sqlite3`) with 6 normalized tables, PK/FK/CHECK/UNIQUE constraints, parameterized SQL, and multi-table JOINs
- **Phase 2 Database**: MongoDB & Mongoose ODM with schema validation, `ObjectId` refs, `.populate()`, and aggregation pipelines
- **Security**: `bcrypt`, `jsonwebtoken` (JWT + expiry), `dotenv`, RBAC middleware
- **File & Stream Processing**: `multer`, `fs/promises`, `stream.Readable`, `stream.Transform`, `stream.promises.pipeline()`
- **Frontend**: React, Vite, React Router, Axios, Framer Motion, Lucide Icons, Light-Theme CSS
- **Testing**: Automated Phase 1 & Phase 2 integration suites (`tests/`), Postman Collection (`postman/`)

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v18+`
- npm `v9+`
- Git
- MongoDB local instance or MongoDB Atlas connection string (for Phase 2)

### 2. Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` at the repository root (`.env` is gitignored and must never be committed):

```bash
cp .env.example .env
```

Edit `.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# Set "sqlite" for Phase 1 or "mongodb" for Phase 2
DB_PHASE=sqlite

# Phase 1: SQLite
SQLITE_DB_PATH=./database/sqlite/college_events.db

# Phase 2: MongoDB (Local or Atlas)
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/college_event_ticketing

JWT_SECRET=replace_with_a_long_random_secret_key_at_least_32_chars
JWT_EXPIRES_IN=7d
MAX_POSTER_SIZE_MB=2
UPLOAD_DIR=./uploads/posters

# Email / SMTP Configuration (Nodemailer - Gmail SMTP with App Password)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_char_gmail_app_password
SMTP_FROM=your_email@gmail.com
# Optional HTTPS email API (recommended for Render Free Tier where SMTP ports 587/465 are blocked):
BREVO_API_KEY=your_brevo_api_key
USE_ETHEREAL_TEST=false
```

---

## Running Phase 1 (SQLite) & Phase 2 (MongoDB)

### Phase 1 — SQLite
```bash
cd server
npm run seed:sqlite      # Creates schema & seeds sample data (idempotent)
npm run start:sqlite     # Starts backend on http://localhost:5000 using SQLite
```

### Phase 2 — MongoDB
```bash
cd server
npm run seed:mongodb     # Seeds MongoDB collections (idempotent)
npm run start:mongodb    # Starts backend on http://localhost:5000 using MongoDB
```

### Start Frontend (React + Vite)
```bash
cd client
npm run dev              # Starts UI on http://localhost:5173 (proxies /api & /uploads to :5000)
```

---

## Seeded Demo Login Credentials

All seeded demo accounts use the password **`Demo@1234`**:

| Role | Email | Name |
|---|---|---|
| **Admin** | `admin@college.edu` | Dr. Ananya Rao (Admin) |
| **Organiser** | `organiser@college.edu` | Gongupally Spandana |
| **Organiser** | `srisanth.org@college.edu` | Gunukuntla Srisanth Reddy |
| **Attendee** | `attendee@college.edu` | Gopularam Architha |
| **Attendee** | `akash@college.edu` | Gollagari Akash Reddy |
| **Attendee** | `navya@college.edu` | Jayavarapu Navya Sree |

---

## Complete API Endpoint Reference

| Method | Endpoint | Auth | Allowed Roles | Route Owner / Controller Owner / Validator Owner |
|---|---|---|---|---|
| `GET` | `/api/health` | No | Public | Navya (`app.js`) |
| `POST` | `/api/auth/register` | No | Public (`attendee` / `organiser`) | Navya (`authRoutes`) / Akash (`authController`) / Srisanth (`authValidator`) |
| `POST` | `/api/auth/login` | No | Public | Navya (`authRoutes`) / Akash (`authController`) / Srisanth (`authValidator`) |
| `GET` | `/api/auth/google-config` | No | Public | Navya (`authRoutes`) / Akash (`authController`) |
| `POST` | `/api/auth/google` | No | Public (Google ID token) | Navya (`authRoutes`) / Akash (`authController`) / Srisanth (`authValidator`) |
| `GET` | `/api/auth/me` | JWT | All authenticated | Navya (`authRoutes`) / Akash (`authController`) |
| `PUT` | `/api/auth/profile` | JWT | All authenticated | Navya (`authRoutes`) / Akash (`authController`) / Srisanth (`authValidator`) |
| `GET` | `/api/users` | JWT | `admin` | Navya (`userRoutes`) / Architha (`userController`) |
| `GET` | `/api/users/stats/overview` | JWT | `admin` | Navya (`userRoutes`) / Architha (`userController`) |
| `GET` | `/api/users/:id` | JWT | `admin` or self | Navya (`userRoutes`) / Architha (`userController`) |
| `PUT` | `/api/users/:id/role` | JWT | `admin` | Navya (`userRoutes`) / Architha (`userController`) / Srisanth (`authValidator`) |
| `GET` | `/api/clubs` | Optional | Public | Navya (`clubRoutes`) / Architha (`clubController`) |
| `GET` | `/api/clubs/:id` | No | Public | Navya (`clubRoutes`) / Architha (`clubController`) |
| `POST` | `/api/clubs` | JWT | `admin`, `organiser` | Navya (`clubRoutes`) / Architha (`clubController`) / Srisanth (`clubValidator`) |
| `PUT` | `/api/clubs/:id` | JWT | `admin`, owning `organiser` | Navya (`clubRoutes`) / Architha (`clubController`) / Srisanth (`clubValidator`) |
| `DELETE` | `/api/clubs/:id` | JWT | `admin`, owning `organiser` | Navya (`clubRoutes`) / Architha (`clubController`) |
| `GET` | `/api/events/public` | No | Public (published upcoming) | Navya (`eventRoutes`) / Architha (`eventController`) |
| `GET` | `/api/events` | JWT | `admin`, `organiser`, `attendee` | Navya (`eventRoutes`) / Architha (`eventQueryController`) / Srisanth (`eventQueryValidator`) |
| `GET` | `/api/events/:id` | Optional | Public (published) / Owner (draft) | Navya (`eventRoutes`) / Architha (`eventController`) |
| `POST` | `/api/events` | JWT | `admin`, `organiser` (club owner) | Navya (`eventRoutes`) / Architha (`eventController`) / Srisanth (`eventValidator`) |
| `PUT` | `/api/events/:id` | JWT | `admin`, owning `organiser` | Navya (`eventRoutes`) / Architha (`eventController`) / Srisanth (`eventValidator`) |
| `DELETE` | `/api/events/:id` | JWT | `admin`, owning `organiser` | Navya (`eventRoutes`) / Architha (`eventController`) |
| `POST` | `/api/events/:id/poster` | JWT | `admin`, owning `organiser` | Navya (`eventRoutes`, `uploadMiddleware`) / Architha (`eventController`) |
| `GET` | `/api/events/:eventId/attendees/export` | JWT | `admin`, owning `organiser` | Navya (`eventRoutes`, `attendeeCsvStream`) / Architha (`exportController`) |
| `GET` | `/api/ticket-types` | No | Public | Navya (`ticketTypeRoutes`) / Architha (`ticketTypeController`) |
| `GET` | `/api/ticket-types/:id` | No | Public | Navya (`ticketTypeRoutes`) / Architha (`ticketTypeController`) |
| `POST` | `/api/ticket-types` | JWT | `admin`, owning `organiser` | Navya (`ticketTypeRoutes`) / Architha (`ticketTypeController`) / Srisanth (`ticketTypeValidator`) |
| `PUT` | `/api/ticket-types/:id` | JWT | `admin`, owning `organiser` | Navya (`ticketTypeRoutes`) / Architha (`ticketTypeController`) / Srisanth (`ticketTypeValidator`) |
| `DELETE` | `/api/ticket-types/:id` | JWT | `admin`, owning `organiser` | Navya (`ticketTypeRoutes`) / Architha (`ticketTypeController`) |
| `GET` | `/api/registrations` | JWT | `admin`, `organiser`, `attendee` (scoped) | Navya (`registrationRoutes`) / Architha (`registrationController`) |
| `GET` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Navya (`registrationRoutes`) / Architha (`registrationController`) |
| `GET` | `/api/registrations/:id/ticket-pdf` | JWT | `admin`, event `organiser`, owner `attendee` | Navya (`registrationRoutes`) / Architha (`registrationController`, `ticketPdf`) |
| `POST` | `/api/registrations` | JWT | `attendee` | Navya (`registrationRoutes`) / Architha (`registrationController`) / Srisanth (`registrationValidator`) |
| `POST` | `/api/registrations/:id/resend-email` | JWT | `admin`, event `organiser`, owner `attendee` | Navya (`registrationRoutes`, `emailService`) / Architha (`registrationController`) |
| `PUT` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Navya (`registrationRoutes`) / Architha (`registrationController`) / Srisanth (`registrationValidator`) |
| `DELETE` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Navya (`registrationRoutes`) / Architha (`registrationController`) |
| `GET` | `/api/check-ins` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) |
| `GET` | `/api/check-ins/stats/:eventId` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) |
| `GET` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) |
| `POST` | `/api/check-ins` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) / Srisanth (`checkInValidator`) |
| `PUT` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) / Srisanth (`checkInValidator`) |
| `DELETE` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Navya (`checkInRoutes`) / Architha (`checkInController`) |

---

## Testing & Postman

### Automated Test Suites
```bash
cd server
npm run test:sqlite     # Runs 12 Phase 1 SQLite integration suites
npm run test:mongodb    # Runs 8 Phase 2 MongoDB integration suites
```

### Postman Testing
1. Import `postman/College_Event_Ticketing.postman_collection.json`.
2. Import `postman/College_Event_Ticketing.postman_environment.json` and select it.
3. Run **Login Admin / Organiser / Attendee** requests first — test scripts automatically save JWT tokens and created resource IDs into environment variables.
4. Execute both success and failure requests across Phase 1 (`npm run start:sqlite`) and Phase 2 (`npm run start:mongodb`).

---

## Git Tags & Branch Workflow

- `v1-sqlite` — Phase 1 SQLite deliverable.
- `v2-mongodb` — Phase 2 MongoDB + React Vite frontend + documentation deliverable.
- Recommended team branches: `feat/akash-middleware-auth`, `feat/spandana-database-models`, `feat/architha-controllers-logic`, `feat/srisanth-validation`, `feat/navya-routes-frontend`.

## Known Limitations
- Payment gateway settlement is out of scope; ticket prices are tracked for display and reporting.
- Real Gmail email delivery requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, and a Gmail App Password (`SMTP_PASS`) configured in `.env`; if SMTP credentials are missing, bookings still confirm and the user is notified so they can download the PDF or retry **Resend Email** once SMTP is configured.
- Each member should commit their assigned files on their own GitHub branch using their own Git account.
