# Viva Preparation Guide — Gopularam Architha

**Section:** AIML 2B | **Learning Group:** LG-3  
**Owned Module:** Ticket Types & Registrations (Concurrency & Overbooking Prevention)

## 1. Module Overview
You own Ticket Type CRUD, Registration CRUD, unique ticket code generation, real-time seat availability calculation, duplicate registration prevention, and atomic overbooking prevention across both SQLite and MongoDB.

## 2. Files Owned
- Routes: `server/routes/ticketTypeRoutes.js`, `server/routes/registrationRoutes.js`
- Controllers: `server/controllers/ticketTypeController.js`, `server/controllers/registrationController.js`
- Validators: `server/validators/ticketTypeValidator.js`, `server/validators/registrationValidator.js`
- Utils: `server/utils/ticketCode.js`
- Phase 1 SQLite: `ticket_types` & `registrations` tables, `ticketTypeRepo.js`, `registrationRepo.js`
- Phase 2 MongoDB: `server/models/TicketType.js`, `server/models/Registration.js`, MongoDB `ticketTypeRepo.js` & `registrationRepo.js`

## 3. Endpoints Owned
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/ticket-types` | Public | List ticket tiers with live `soldCount` and `availableSeats` |
| POST / PUT / DELETE | `/api/ticket-types` | Admin or Owning Organiser | Manage ticket tiers & quantities |
| GET | `/api/registrations` | Authenticated | Attendees see own; Organisers see their events; Admin sees all |
| GET / PUT / DELETE | `/api/registrations/:id` | Owner / Event Organiser / Admin | View, cancel, or delete registration |
| POST | `/api/registrations` | Authenticated | Atomically reserve seat & generate unique `ticketCode` |

## 4. Database & Concurrency Design
- **Duplicate Prevention**:
  - SQLite partial unique index: `CREATE UNIQUE INDEX idx_unique_active_registration ON registrations(event_id, user_id) WHERE status = 'confirmed';`
  - MongoDB partial unique index: `{ event: 1, user: 1 }, { unique: true, partialFilterExpression: { status: 'confirmed' } }`
- **Overbooking Prevention**:
  - **Phase 1 (SQLite)**: `withSQLiteTransaction()` runs `BEGIN IMMEDIATE ... COMMIT/ROLLBACK` serialized through an async mutex queue so two simultaneous requests for the last 1 seat cannot both pass the capacity check.
  - **Phase 2 (MongoDB)**: `TicketType.findOneAndUpdate({ _id: ticketTypeId, event: eventId, $expr: { $lt: ['$soldCount', '$quantity'] } }, { $inc: { soldCount: 1 } })` atomically claims a seat in one database operation; if `Registration.create` fails, `soldCount` is rolled back by `-1`.

## 5. Viva Q&A
1. **Why not just check `if (sold < quantity)` in JavaScript and then `INSERT`?** Under concurrent requests (tested in `Promise.all`), two requests can both read `sold = 0` before either inserts, selling 2 tickets for 1 seat (race condition). SQLite `BEGIN IMMEDIATE` and MongoDB's conditional `$expr` `findOneAndUpdate` eliminate this race.
2. **How are available seats calculated?** Dynamically from `quantity - COUNT(confirmed registrations)`, never hardcoded.

## 6. Live Modification Exercise
- *Task*: Enforce a maximum ticket price limit (e.g., `max: 5000`) in `ticketTypeValidator.js`, or block cancellations within 2 hours of `eventDate`.
