# Viva Preparation Guide — Gongupally Spandana

**Section:** AIML 2B | **Learning Group:** LG-3  
**Owned Module:** Clubs, Events & Event Poster File Uploads

## 1. Module Overview
You own Club CRUD, Event CRUD, organiser-to-club/event ownership enforcement, and the mandatory **file-handling task** (uploading event posters to disk using `fs/promises` + async/await with size, MIME, magic-byte, and path-traversal safety).

## 2. Files Owned
- Routes: `server/routes/clubRoutes.js`, `server/routes/eventRoutes.js` (CRUD + `/poster`)
- Controllers: `server/controllers/clubController.js`, `server/controllers/eventController.js`
- Middleware: `server/middleware/uploadMiddleware.js`
- Validators: `server/validators/clubValidator.js`, `server/validators/eventValidator.js`
- Phase 1 SQLite: `clubs` & `events` tables, `clubRepo.js`, `eventRepo.js`
- Phase 2 MongoDB: `server/models/Club.js`, `server/models/Event.js`, MongoDB `clubRepo.js` & `eventRepo.js`

## 3. Endpoints Owned
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/clubs` | Public / Optional Auth | List clubs with organiser name & event counts |
| POST | `/api/clubs` | Admin, Organiser | Create a club |
| PUT / DELETE | `/api/clubs/:id` | Admin or Owning Organiser | Update or delete club |
| GET | `/api/events/public` | Public | Upcoming published events for landing page |
| GET | `/api/events/:id` | Public (published) / Owner (draft) | Event details + ticket types |
| POST | `/api/events` | Admin or Owning Organiser | Create event under managed club |
| PUT / DELETE | `/api/events/:id` | Admin or Owning Organiser | Update or delete event |
| POST | `/api/events/:id/poster` | Admin or Owning Organiser | Upload poster image to disk via `fs/promises` |

## 4. Key Code Explanations
- **Ownership Check**: Organisers can only create events in clubs where `club.organiserId === req.user.id`, and can only edit/delete/upload posters for events they own.
- **File Handling (`uploadMiddleware.js`)**:
  1. Multer validates MIME type (`image/jpeg`, `image/png`, `image/webp`), extension match, and max size (`2 MB` from `.env`).
  2. `hasValidImageMagicBytes()` inspects file header bytes (`89 50 4E 47` for PNG, `FF D8 FF` for JPEG, `RIFF...WEBP` for WEBP) to prevent disguised files.
  3. `savePosterToDisk()` uses `fs.mkdir(..., { recursive: true })` and `fs.writeFile(...)` with a sanitized filename (`poster-<eventId>-<timestamp>-<rand>.<ext>`) and `path.resolve` prefix check to block path traversal.
  4. `deletePosterFromDisk()` cleans up replaced/deleted posters via `fs.unlink()`.

## 5. Viva Q&A
1. **Why use `fs/promises` with `async/await` instead of `fs.writeFileSync`?** Synchronous file I/O blocks Node's single-threaded event loop; `fs/promises` keeps the server responsive under concurrent requests and propagates errors cleanly to `try/catch` and `next(err)`.
2. **How do you prevent path traversal?** We strip directory paths using `path.basename(filename)` and verify `path.resolve(uploadRoot, filename).startsWith(uploadRoot + path.sep)`.

## 6. Live Modification Exercise
- *Task*: Add `'Workshop'` / `'Sports'` enum validation to `eventValidator.js`, or increase `MAX_POSTER_SIZE_MB` and test rejecting an oversized file.
