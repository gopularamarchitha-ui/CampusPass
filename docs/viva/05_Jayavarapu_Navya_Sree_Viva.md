# Viva Preparation Guide — Jayavarapu Navya Sree

**Section:** AIML 2B | **Learning Group:** LG-3  
**Owned Module:** Event Query API (`GET /api/events`), CSV Stream Export & System Integration

## 1. Module Overview
You own the mandatory `GET /api/events` search/filter/sort/pagination endpoint, the mandatory streaming CSV attendee export (`GET /api/events/:eventId/attendees/export`) using Readable + Transform + Writable streams connected via `pipeline()`, request/error logging middleware, Postman collection, and project documentation.

## 2. Files Owned
- Controllers: `server/controllers/eventQueryController.js`, `server/controllers/exportController.js`
- Streams: `server/streams/attendeeCsvStream.js`
- Middleware: `server/middleware/requestLogger.js`, `server/middleware/errorHandler.js`
- Validators: `server/validators/eventQueryValidator.js`
- Phase 1 SQLite: `queryEvents()` & `fetchAttendeesBatch()` in SQLite repos
- Phase 2 MongoDB: `queryEvents()` aggregation pipeline & `fetchAttendeesBatch()` in MongoDB repos
- Testing & Docs: `postman/*`, `tests/*`, `README.md`

## 3. Endpoints Owned
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/events` | Authenticated (`admin`, `organiser`, `attendee`) | Search, filter, sort, paginate events |
| GET | `/api/events/:eventId/attendees/export` | Admin or Event Organiser | Stream attendee list as downloadable CSV |

## 4. Key Technical Explanations
- **Query Endpoint (`GET /api/events`)**:
  - Supports `search` (case-insensitive `LOWER(title) LIKE LOWER(?)` in SQLite; escaped case-insensitive `RegExp` in MongoDB), `club`, `category`, `startDate`, `endDate`, `sortBy` (`date` | `seatsLeft`), `order` (`asc` | `desc`), `page`, `limit`.
  - Validates query parameters (`400` if `endDate < startDate`, invalid `sortBy`, or invalid `limit`).
  - Computes real `seatsLeft = totalCapacity - confirmedRegistrations`.
- **CSV Export Stream (`attendeeCsvStream.js`)**:
  - `AttendeeBatchReadable` (`Readable`, `objectMode: true`): pulls attendees in small batches of 50 rows (`LIMIT 50 OFFSET ...` in SQLite, `.skip().limit()` in MongoDB) inside `_read()`, never loading the whole dataset into RAM.
  - `CsvRowTransform` (`Transform`): emits the CSV header row first (even for 0 attendees!) and converts each attendee object into an RFC-4180 escaped CSV row.
  - `await pipeline(readable, transformer, res)` connects Readable -> Transform -> Writable HTTP response `res`, automatically handling backpressure and cleaning up streams on errors.

## 5. Viva Q&A
1. **Why use `stream.promises.pipeline()` instead of `.pipe()`?** `.pipe()` does not automatically forward errors or destroy upstream/downstream streams when a failure or client disconnect occurs, causing memory/file descriptor leaks. `pipeline()` propagates errors cleanly and awaits stream completion.
2. **What happens if an event has 0 attendees during CSV export?** `CsvRowTransform._flush()` calls `_emitHeaderIfNeeded()`, so the client still receives a valid CSV file containing the column headers.

## 6. Live Modification Exercise
- *Task*: Add a `venue` search match to `GET /api/events`, or add a `Club Name` column to `CSV_COLUMNS` in `server/streams/attendeeCsvStream.js`.
