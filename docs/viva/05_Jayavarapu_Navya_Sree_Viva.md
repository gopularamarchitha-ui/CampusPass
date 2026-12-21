# Viva Preparation Guide — Jayavarapu Navya Sree

**GitHub Branch:** `feat/navya-routes-frontend`  
**Assigned Area:** Routes, Frontend, File/Stream Integration & Testing

## 1. Module Overview
You own all Express routes, application bootstrap (`app.js`, `server.js`), the CSV streaming pipeline (`Readable` + `Transform` + `pipeline()`), poster upload middleware (`fs/promises` + Multer), the complete light-themed React + Vite frontend (`client/`), automated test suites (`tests/`), Postman collection, and project documentation.

## 2. Exact Files Owned
- Express Routes & App: `server/routes/*.js`, `server/app.js`, `server/server.js`, `server/package.json`
- File & Stream Integration: `server/middleware/uploadMiddleware.js`, `server/streams/attendeeCsvStream.js`
- Frontend: `client/index.html`, `client/package.json`, `client/vite.config.js`, `client/src/**`
- Testing & Docs: `tests/run-sqlite-tests.js`, `tests/run-mongodb-tests.js`, `postman/*`, `sample-data/*`, `README.md`, `docs/CONTRIBUTION_OWNERSHIP.md`, `docs/EVALUATION_CHECKLIST.md`

## 3. Key Technical Explanations
- **Express Routing (`server/routes/*.js`)**: Connects `authenticate`, `authorize(...)`, Srisanth's validators, `validateRequest`, and Architha/Akash's controllers cleanly per resource.
- **CSV Stream Export (`server/streams/attendeeCsvStream.js`)**:
  - `AttendeeBatchReadable` (`Readable` in `objectMode`) pulls 50 records at a time via `fetchBatchFn(limit, offset)` so large datasets never load into memory all at once.
  - `CsvRowTransform` (`Transform`) writes the CSV header row (even when an event has 0 attendees) and RFC-4180 escapes each row.
  - `await pipeline(readable, transformer, res)` streams directly into Express's HTTP Writable `res` with automatic backpressure and error cleanup.
- **Poster Upload (`server/middleware/uploadMiddleware.js`)**: Uses Multer memory storage + `fs/promises` (`mkdir`, `writeFile`, `access`, `unlink`), validates MIME type, extension match, 2 MB limit, magic bytes, and path-traversal safety (`path.resolve` prefix check).
- **Frontend (`client/src/`)**: React + Vite + Axios client (`services/api.js`) with JWT interceptor, `AuthContext`, `ProtectedRoute`, Framer Motion animations, light theme (`theme.css`), and role-based dashboards.

## 4. Viva Q&A
1. **Why use `stream.promises.pipeline()` instead of `.pipe()`?** `pipeline()` automatically propagates stream errors and cleans up all streams if the client disconnects or a database read fails.
2. **How does the frontend connect to the backend during development?** `client/vite.config.js` proxies `/api` and `/uploads` requests to `http://localhost:5000`, and `services/api.js` attaches `Authorization: Bearer <token>` from `localStorage`.

## 5. Live Modification Exercise
- Add a column to `CSV_COLUMNS` in `attendeeCsvStream.js`, or inspect `client/src/services/api.js` and `server/routes/eventRoutes.js`.
