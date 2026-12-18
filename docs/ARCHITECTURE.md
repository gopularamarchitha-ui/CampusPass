# System Architecture & Database Design — College Event Ticketing and Check-in System

**Course:** Backend Development Fundamentals  
**Section:** AIML 2B | **Learning Group:** LG-3  

## 1. High-Level Architecture

The system follows a clean modular **Layered REST API + React SPA** architecture supporting **two full database phases**:

- **Phase 1 (`v1-sqlite`)**: SQLite relational database with `sqlite` + `sqlite3`, parameterized SQL queries, foreign-key constraints, transactions, and multi-table SQL `JOIN` queries.
- **Phase 2 (`v2-mongodb`)**: MongoDB with Mongoose ODM, schema-level validation, `ObjectId` references, `.populate()`, atomic overbooking prevention, and full query/pagination support, while retaining Phase 1 SQLite compatibility (`DB_PHASE=sqlite` or `DB_PHASE=mongodb`).

### Folder Layout

```text
Ticket-collector-project/
├── client/                     # React + Vite light-themed frontend
│   └── src/
│       ├── components/         # Reusable UI components (Navbar, Cards, Modals, Badges, Alerts)
│       ├── context/            # AuthContext (JWT, user session, role helpers)
│       ├── hooks/              # Custom hooks
│       ├── layouts/            # PublicLayout, DashboardLayout (sidebar)
│       ├── pages/              # Landing, Login, Register, Events, EventDetails, Dashboards, CheckIn, Profile
│       ├── services/           # Axios API client & resource services
│       └── styles/             # Light-theme CSS design system
├── server/                     # Node.js + Express backend
│   ├── config/                 # env.js, multer/upload config
│   ├── controllers/            # Thin HTTP request/response controllers
│   ├── database/
│   │   ├── sqlite/             # SQLite connection, schema.sql, seed.js, repositories
│   │   └── mongodb/            # MongoDB connection, seed.js, repositories
│   ├── logs/                   # access.log and error.log
│   ├── middleware/             # authMiddleware, roleMiddleware, errorHandler, requestLogger, uploadMiddleware
│   ├── models/                 # Mongoose schemas (User, Club, Event, TicketType, Registration, CheckIn)
│   ├── routes/                 # Modular Express routers per resource
│   ├── services/               # Business logic & phase-aware data routing
│   ├── streams/                # Readable attendee cursor & CsvRowTransform + pipeline()
│   ├── uploads/posters/        # Stored event poster images
│   ├── utils/                  # AppError, response formatter, ticket code generator, logger
│   ├── validators/             # express-validator request validation rules
│   ├── app.js                  # Express app configuration
│   └── server.js               # Entry point (connects active DB phase & starts HTTP server)
├── tests/                      # Automated SQLite & MongoDB integration test suites
├── postman/                    # Exported Postman collection & environment JSON
├── sample-data/                # Sample poster & CSV stream test fixtures
└── docs/                       # Architecture, Ownership, Checklist, and 5 Individual Viva Guides
```

## 2. Database Design

### Phase 1: SQLite Relational Schema (`server/database/sqlite/schema.sql`)

Six normalized tables with `PRAGMA foreign_keys = ON;`:

1. **`users`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `name` TEXT NOT NULL
   - `email` TEXT NOT NULL UNIQUE
   - `password_hash` TEXT NOT NULL
   - `role` TEXT NOT NULL CHECK (`role IN ('admin', 'organiser', 'attendee')`)
   - `student_id` TEXT
   - `department` TEXT
   - `created_at` TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `updated_at` TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP

2. **`clubs`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `name` TEXT NOT NULL UNIQUE
   - `description` TEXT NOT NULL
   - `category` TEXT NOT NULL
   - `organiser_id` INTEGER NOT NULL REFERENCES `users(id)` ON DELETE RESTRICT
   - `created_at`, `updated_at`

3. **`events`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `club_id` INTEGER NOT NULL REFERENCES `clubs(id)` ON DELETE CASCADE
   - `created_by` INTEGER NOT NULL REFERENCES `users(id)` ON DELETE RESTRICT
   - `title` TEXT NOT NULL
   - `description` TEXT NOT NULL
   - `category` TEXT NOT NULL
   - `venue` TEXT NOT NULL
   - `event_date` TEXT NOT NULL
   - `registration_deadline` TEXT NOT NULL
   - `status` TEXT NOT NULL DEFAULT `'draft'` CHECK (`status IN ('draft', 'published', 'cancelled')`)
   - `poster_path` TEXT
   - `created_at`, `updated_at`

4. **`ticket_types`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `event_id` INTEGER NOT NULL REFERENCES `events(id)` ON DELETE CASCADE
   - `name` TEXT NOT NULL
   - `description` TEXT
   - `price` REAL NOT NULL DEFAULT 0 CHECK (`price >= 0`)
   - `quantity` INTEGER NOT NULL CHECK (`quantity >= 1`)
   - `created_at`, `updated_at`
   - UNIQUE (`event_id`, `name`)

5. **`registrations`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `event_id` INTEGER NOT NULL REFERENCES `events(id)` ON DELETE CASCADE
   - `ticket_type_id` INTEGER NOT NULL REFERENCES `ticket_types(id)` ON DELETE RESTRICT
   - `user_id` INTEGER NOT NULL REFERENCES `users(id)` ON DELETE CASCADE
   - `ticket_code` TEXT NOT NULL UNIQUE
   - `status` TEXT NOT NULL DEFAULT `'confirmed'` CHECK (`status IN ('confirmed', 'cancelled')`)
   - `registered_at` TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
   - Partial unique index `idx_unique_active_registration ON registrations(event_id, user_id) WHERE status = 'confirmed'` (prevents duplicate active registrations per user per event while preserving audit history if cancelled).

6. **`check_ins`**
   - `id` INTEGER PRIMARY KEY AUTOINCREMENT
   - `registration_id` INTEGER NOT NULL UNIQUE REFERENCES `registrations(id)` ON DELETE CASCADE
   - `event_id` INTEGER NOT NULL REFERENCES `events(id)` ON DELETE CASCADE
   - `checked_in_by` INTEGER NOT NULL REFERENCES `users(id)` ON DELETE RESTRICT
   - `checked_in_at` TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
   - `notes` TEXT

### Phase 2: MongoDB Mongoose Schemas (`server/models/`)

- **`User`**: `name`, `email` (unique, indexed), `passwordHash`, `role` (`admin` | `organiser` | `attendee`), `studentId`, `department`.
- **`Club`**: `name` (unique), `description`, `category`, `organiser` (`ObjectId` ref `User`).
- **`Event`**: `club` (`ObjectId` ref `Club`), `createdBy` (`ObjectId` ref `User`), `title` (indexed), `description`, `category` (indexed), `venue`, `eventDate` (indexed), `registrationDeadline`, `status` (`draft` | `published` | `cancelled`), `posterPath`.
- **`TicketType`**: `event` (`ObjectId` ref `Event`), `name`, `description`, `price` (>= 0), `quantity` (>= 1), `soldCount` (atomic reservation counter synchronized with registrations).
- **`Registration`**: `event` (`ObjectId` ref `Event`), `ticketType` (`ObjectId` ref `TicketType`), `user` (`ObjectId` ref `User`), `ticketCode` (unique, indexed), `status` (`confirmed` | `cancelled`), `registeredAt`, partial unique index on `(event, user)` where `status === 'confirmed'`.
- **`CheckIn`**: `registration` (`ObjectId` ref `Registration`, unique), `event` (`ObjectId` ref `Event`), `checkedInBy` (`ObjectId` ref `User`), `checkedInAt`, `notes`.

## 3. Consistent API Response Contract

- **Success**: `{ "success": true, "message": "...", "data": ..., "meta": ... }`
- **Error**: `{ "success": false, "message": "...", "errors": [...] }`
- **Status Codes**: `200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `500`.
