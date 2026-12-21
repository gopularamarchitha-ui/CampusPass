# Viva Preparation Guide — Gopularam Architha

**GitHub Branch:** `feat/architha-controllers-logic`  
**Assigned Area:** Controllers and Business Logic

## 1. Module Overview
You own all resource controllers and core application business logic (excluding `authController.js`): user administration, club & event management, organiser ownership enforcement, ticket type management, atomic registration & seat availability logic, check-in verification workflow, event search/filter/sort/pagination controller, and CSV export controller.

## 2. Exact Files Owned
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

## 3. Business Logic Highlights
- **Club & Event Ownership (`clubController.js`, `eventController.js`)**: Verifies that an `organiser` can only create events in clubs they own and cannot edit/delete/upload posters for another organiser's events (`403 Forbidden`).
- **Ticket Types & Registrations (`ticketTypeController.js`, `registrationController.js`)**:
  - Prevents lowering `quantity` below `soldCount` and prevents deleting ticket types with active registrations (`409 Conflict`).
  - Generates unique ticket codes via `generateTicketCode()` (`TKT-<eventId>-<randomHex>`).
  - Enforces scoped visibility (`attendee` sees only own registrations; `organiser` sees own events' registrations; `admin` sees all).
- **Check-in Workflow (`checkInController.js`)**: Verifies staff authority, checks ticket existence (`404`), event match (`400`), confirmed status (`400`), and duplicate check-in (`409`), and exposes event turnout statistics.
- **Query & Export Controllers (`eventQueryController.js`, `exportController.js`)**: Passes validated query filters/sort/pagination to `repos.events.queryEvents()`, and sets CSV download headers before invoking the stream pipeline.

## 4. Viva Q&A
1. **Why keep controllers separate from database queries?** Controllers handle HTTP status codes, ownership rules, and response formatting (`sendSuccess`), while repositories handle SQLite/MongoDB persistence—making Phase 1 and Phase 2 interchangeable.
2. **What prevents an attendee from cancelling a ticket after checking in?** `registrationController.updateRegistration` checks `if (req.body.status === 'cancelled' && existing.checkedIn)` and returns `409 Conflict`.

## 5. Live Modification Exercise
- Add a check in `createCheckIn` to reject check-ins if `event.status === 'cancelled'`, or add a response field in `getSystemStats`.
