# Viva Preparation Guide — Gongupally Spandana

**GitHub Branch:** `feat/spandana-database-models`  
**Assigned Area:** Database and Models (SQLite Phase 1 & MongoDB Phase 2)

## 1. Module Overview
You own the complete data layer for both phases: SQLite relational schema, connection & transaction management, parameterized SQLite repositories with SQL `JOIN`s, MongoDB connection, Mongoose schemas with validation and `ObjectId` references, MongoDB repositories with `.populate()` and aggregation pipelines, and database seed scripts.

## 2. Exact Files Owned
- `server/database/sqlite/connection.js`, `schema.sql`, `seed.js`, `repositories/*.js`
- `server/database/mongodb/connection.js`, `seed.js`, `repositories/*.js`
- `server/models/User.js`, `Club.js`, `Event.js`, `TicketType.js`, `Registration.js`, `CheckIn.js`
- `server/services/repoFactory.js`
- `docs/ARCHITECTURE.md`

## 3. Database Design & Key Code Explanations
- **Phase 1 SQLite (`schema.sql`, `sqlite/connection.js`)**:
  - Six normalized tables (`users`, `clubs`, `events`, `ticket_types`, `registrations`, `check_ins`) with `PRAGMA foreign_keys = ON;`, `CHECK` constraints, `UNIQUE` constraints, and partial unique index `idx_unique_active_registration`.
  - Parameterized `?` SQL queries only (zero string concatenation of user inputs).
  - Multi-table `JOIN` queries in `clubRepo.js`, `eventRepo.js`, `registrationRepo.js`, and `checkInRepo.js`.
  - `withSQLiteTransaction()` serializes `BEGIN IMMEDIATE ... COMMIT/ROLLBACK` across async requests to prevent concurrent overbooking.
- **Phase 2 MongoDB (`models/*.js`, `mongodb/repositories/*.js`)**:
  - Mongoose schema validation (`required`, `enum`, `min`, `match`, custom `registrationDeadline <= eventDate` validator).
  - `ObjectId` references + `.populate()` across clubs, events, ticket types, registrations, and check-ins.
  - `eventRepo.queryEvents()` uses MongoDB aggregation (`$match`, `$lookup`, `$addFields` for real `seatsLeft`, `$sort`, `$facet` pagination).
  - `registrationRepo.createAtomic()` uses atomic `findOneAndUpdate` with `$expr: { $lt: ['$soldCount', '$quantity'] }` to prevent race-condition overbooking.
- **Dual-Phase Switch (`repoFactory.js`)**: Switches cleanly between SQLite and MongoDB via `DB_PHASE`.

## 4. Viva Q&A
1. **How do you prevent SQL injection in Phase 1?** Every query passes values in parameter arrays (`[email, id]`) with `?` placeholders in `sqlite`.
2. **How do you handle invalid MongoDB IDs?** Each repository calls `assertValidId(id)` using `mongoose.Types.ObjectId.isValid(id)` and throws a `400` `AppError` instead of crashing.

## 5. Live Modification Exercise
- Add an index on `venue` or `status` in `schema.sql` / `Event.js`, or inspect one of the SQL `JOIN` queries in `registrationRepo.js`.
