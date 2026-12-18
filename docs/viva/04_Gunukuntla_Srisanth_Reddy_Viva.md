# Viva Preparation Guide — Gunukuntla Srisanth Reddy

**Section:** AIML 2B | **Learning Group:** LG-3  
**Owned Module:** Check-ins & Ticket Verification Workflow

## 1. Module Overview
You own the authorised check-in CRUD workflow, ticket-code verification, event matching, registration validity verification, duplicate check-in prevention, check-in timestamps, staff audit tracking (`checkedInBy`), and check-in statistics across SQLite and MongoDB.

## 2. Files Owned
- Routes: `server/routes/checkInRoutes.js`
- Controllers: `server/controllers/checkInController.js`
- Validators: `server/validators/checkInValidator.js`
- Phase 1 SQLite: `check_ins` table in `schema.sql`, `server/database/sqlite/repositories/checkInRepo.js`
- Phase 2 MongoDB: `server/models/CheckIn.js`, `server/database/mongodb/repositories/checkInRepo.js`
- Frontend Page: `client/src/pages/CheckInPage.jsx`

## 3. Endpoints Owned
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/check-ins` | Admin, Owning Organiser | List check-in records |
| GET | `/api/check-ins/stats/:eventId` | Admin, Owning Organiser | Confirmed, checked-in, pending & turnout rate |
| GET | `/api/check-ins/:id` | Admin, Owning Organiser | Single check-in details |
| POST | `/api/check-ins` | Admin, Owning Organiser | Verify ticket code & record check-in |
| PUT | `/api/check-ins/:id` | Admin, Owning Organiser | Update gate check-in notes |
| DELETE | `/api/check-ins/:id` | Admin, Owning Organiser | Delete check-in record (204) |

## 4. Verification Pipeline in `createCheckIn`
1. `verifyCheckInAuthority()` ensures only `admin` or the event's `organiser` can perform check-in (`403` for attendees or other organisers).
2. `findByTicketCode(ticketCode)` checks whether the ticket code exists (`404` if invalid).
3. Verifies `registration.eventId === eventId` (`400` if ticket belongs to a different event).
4. Verifies `registration.status === 'confirmed'` (`400` if cancelled).
5. Checks `findByRegistrationId(registration.id)` + database `UNIQUE` constraint on `registration_id`/`registration` (`409 Conflict` if already checked in).
6. Saves timestamp (`checkedInAt`) and `checkedInBy` (`req.user.id`).

## 5. Viva Q&A
1. **Why didn't we add a 4th `volunteer` role?** The project brief strictly mandates exactly three roles (`admin`, `organiser`, `attendee`). Check-in is implemented as a protected workflow for authorised `organiser` and `admin` accounts.
2. **How are duplicate check-ins prevented at both app and database levels?** The controller queries `findByRegistrationId` to return a descriptive `409 Conflict` with the check-in timestamp, and both SQLite (`registration_id UNIQUE`) and MongoDB (`registration: { unique: true }`) enforce uniqueness at the DB layer.

## 6. Live Modification Exercise
- *Task*: Add a `gateName` field to `createCheckInValidator` and `CheckIn`, or prevent check-in if the event status is `cancelled`.
