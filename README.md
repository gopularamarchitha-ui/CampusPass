# College Event Ticketing and Check-in System (CampusPass)

**Course:** Backend Development Fundamentals  
**Section:** AIML 2B  
**Learning Group:** LG-3  

A full-stack college event ticketing, registration, and gate check-in platform where clubs publish events, students reserve limited seats with unique ticket codes, and authorised staff verify check-ins. Built across **two complete, independent, and demonstrable database phases**: **Phase 1 (SQLite)** and **Phase 2 (MongoDB / Mongoose)**.

---

## Team Members & Module Ownership

| # | Team Member | Module Owned | Endpoints / Features |
|---|---|---|---|
| 1 | **Gollagari Akash Reddy** | Authentication & User Management | `/api/auth/*`, `/api/users/*`, bcrypt hashing, JWT auth, RBAC (`admin`, `organiser`, `attendee`) |
| 2 | **Gongupally Spandana** | Clubs, Events & Poster Uploads | `/api/clubs/*`, `/api/events/:id`, `/api/events/:id/poster` (`fs/promises` + Multer validation) |
| 3 | **Gopularam Architha** | Ticket Types & Registrations | `/api/ticket-types/*`, `/api/registrations/*`, ticket codes, atomic overbooking & duplicate prevention |
| 4 | **Gunukuntla Srisanth Reddy** | Check-ins & Gate Verification | `/api/check-ins/*`, `/api/check-ins/stats/:eventId`, ticket verification, duplicate check-in block |
| 5 | **Jayavarapu Navya Sree** | Query API, CSV Stream Export & Integration | `GET /api/events` (search/filter/sort/pagination), `GET /api/events/:eventId/attendees/export` (`pipeline()`), logging, Postman, docs |

---

## Features

- **Role-Based Access Control (RBAC)**: Strictly enforces `admin`, `organiser`, and `attendee` permissions on every backend route.
- **Dual Database Support**: Switch seamlessly between **Phase 1 (SQLite)** (`DB_PHASE=sqlite`) and **Phase 2 (MongoDB)** (`DB_PHASE=mongodb`) without losing either phase.
- **Atomic Seat Reservation**: Uses serialized `BEGIN IMMEDIATE` transactions in SQLite and conditional atomic `$expr` updates in MongoDB so concurrent bookings never exceed ticket capacity.
- **Real File Handling (`fs/promises`)**: Uploads event posters (JPEG/PNG/WEBP, max 2 MB) with MIME, extension, magic-byte, and path-traversal checks.
- **Streaming CSV Export (`pipeline()`)**: Streams event attendees in batches using custom `Readable` + `CsvRowTransform` (`Transform`) -> HTTP `Writable` response without loading all records into memory.
- **Advanced Event Query API**: Protected `GET /api/events` supporting case-insensitive `search`, `club`, `category`, `startDate`, `endDate`, `sortBy` (`date` / `seatsLeft`), `order`, and pagination.
- **Light-Themed React + Vite UI**: Clean white/soft-blue responsive interface with Landing Page, Event Browser, Event Details, Admin Dashboard, Organiser Dashboard, Attendee Dashboard, Check-in Station, and Profile Page.

---

## Technology Stack

- **Backend**: Node.js, Express.js, REST API, `express-validator`, `morgan`, `helmet`, `cors`
- **Phase 1 Database**: SQLite (`sqlite`, `sqlite3`) with 6 normalized tables, PK/FK/CHECK/UNIQUE constraints, parameterized SQL, and multi-table JOINs
- **Phase 2 Database**: MongoDB & Mongoose ODM with schema validation, `ObjectId` refs, `.populate()`, and aggregation pipelines
- **Security**: `bcrypt`, `jsonwebtoken` (JWT + expiry), `dotenv`, RBAC middleware
- **File & Stream Processing**: `multer`, `fs/promises`, `stream.Readable`, `stream.Transform`, `stream.promises.pipeline()`
- **Frontend**: React, Vite, React Router, Axios, Lucide Icons, Light-Theme CSS
- **Testing**: Automated Phase 1 & Phase 2 integration suites (`tests/`), Postman Collection (`postman/`)

---

## Installation & Setup

### 1. Prerequisites
- Node.js `v18+` (tested on `v24.16.0`)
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

| Method | Endpoint | Auth | Allowed Roles | Owner |
|---|---|---|---|---|
| `GET` | `/api/health` | No | Public | Navya Sree |
| `POST` | `/api/auth/register` | No | Public (`attendee` / `organiser`) | Akash Reddy |
| `POST` | `/api/auth/login` | No | Public | Akash Reddy |
| `GET` | `/api/auth/me` | JWT | All authenticated | Akash Reddy |
| `PUT` | `/api/auth/profile` | JWT | All authenticated | Akash Reddy |
| `GET` | `/api/users` | JWT | `admin` | Akash Reddy |
| `GET` | `/api/users/stats/overview` | JWT | `admin` | Akash Reddy |
| `GET` | `/api/users/:id` | JWT | `admin` or self | Akash Reddy |
| `PUT` | `/api/users/:id/role` | JWT | `admin` | Akash Reddy |
| `GET` | `/api/clubs` | Optional | Public | Spandana |
| `GET` | `/api/clubs/:id` | No | Public | Spandana |
| `POST` | `/api/clubs` | JWT | `admin`, `organiser` | Spandana |
| `PUT` | `/api/clubs/:id` | JWT | `admin`, owning `organiser` | Spandana |
| `DELETE` | `/api/clubs/:id` | JWT | `admin`, owning `organiser` | Spandana |
| `GET` | `/api/events/public` | No | Public (published upcoming) | Spandana |
| `GET` | `/api/events` | JWT | `admin`, `organiser`, `attendee` | Navya Sree |
| `GET` | `/api/events/:id` | Optional | Public (published) / Owner (draft) | Spandana |
| `POST` | `/api/events` | JWT | `admin`, `organiser` (club owner) | Spandana |
| `PUT` | `/api/events/:id` | JWT | `admin`, owning `organiser` | Spandana |
| `DELETE` | `/api/events/:id` | JWT | `admin`, owning `organiser` | Spandana |
| `POST` | `/api/events/:id/poster` | JWT | `admin`, owning `organiser` | Spandana |
| `GET` | `/api/events/:eventId/attendees/export` | JWT | `admin`, owning `organiser` | Navya Sree |
| `GET` | `/api/ticket-types` | No | Public | Architha |
| `GET` | `/api/ticket-types/:id` | No | Public | Architha |
| `POST` | `/api/ticket-types` | JWT | `admin`, owning `organiser` | Architha |
| `PUT` | `/api/ticket-types/:id` | JWT | `admin`, owning `organiser` | Architha |
| `DELETE` | `/api/ticket-types/:id` | JWT | `admin`, owning `organiser` | Architha |
| `GET` | `/api/registrations` | JWT | `admin`, `organiser`, `attendee` (scoped) | Architha |
| `GET` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Architha |
| `POST` | `/api/registrations` | JWT | `admin`, `organiser`, `attendee` | Architha |
| `PUT` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Architha |
| `DELETE` | `/api/registrations/:id` | JWT | `admin`, event `organiser`, owner `attendee` | Architha |
| `GET` | `/api/check-ins` | JWT | `admin`, owning `organiser` | Srisanth Reddy |
| `GET` | `/api/check-ins/stats/:eventId` | JWT | `admin`, owning `organiser` | Srisanth Reddy |
| `GET` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Srisanth Reddy |
| `POST` | `/api/check-ins` | JWT | `admin`, owning `organiser` | Srisanth Reddy |
| `PUT` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Srisanth Reddy |
| `DELETE` | `/api/check-ins/:id` | JWT | `admin`, owning `organiser` | Srisanth Reddy |

---

## File Upload & CSV Export Usage

### Event Poster Upload (`POST /api/events/:id/poster`)
- Send `multipart/form-data` with field name `poster`.
- Allowed formats: `.jpg`, `.jpeg`, `.png`, `.webp` (verified by MIME type, extension, and magic bytes).
- Maximum size: `2 MB`.
- Stored safely in `server/uploads/posters/` via `fs/promises` and served at `/uploads/posters/<filename>`.

### Attendee CSV Stream Export (`GET /api/events/:eventId/attendees/export`)
- Streams records in 50-row batches through `AttendeeBatchReadable` -> `CsvRowTransform` -> HTTP `res` via `stream.promises.pipeline()`.
- Safely handles empty attendee lists (returns header row) and CSV cell escaping.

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
4. Execute both success and failure folders across Phase 1 (`npm run start:sqlite`) and Phase 2 (`npm run start:mongodb`).

---

## Git Tags for Two-Phase Evaluation

- `v1-sqlite` — Pure Phase 1 SQLite deliverable.
- `v2-mongodb` — Complete Phase 2 MongoDB migration + light-themed React frontend + full documentation (with Phase 1 SQLite preserved).

```bash
git tag -l                  # List tags
git checkout v1-sqlite      # Inspect Phase 1 standalone SQLite tag
git checkout v2-mongodb     # Inspect Phase 2 full submission
```

## Known Limitations
- Email notifications and payment gateway settlement are out of scope for this academic project; ticket prices are tracked for display and reporting.
- Individual team member commits must be made by each member using their own Git account on feature branches as documented in `docs/CONTRIBUTION_OWNERSHIP.md`.
