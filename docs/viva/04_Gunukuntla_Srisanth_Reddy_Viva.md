# Viva Preparation Guide — Gunukuntla Srisanth Reddy

**GitHub Branch:** `feat/srisanth-validation`  
**Assigned Area:** Request Validation

## 1. Module Overview
You own all input validation rules and the central validation middleware across every write (`POST`, `PUT`) and query (`GET /api/events`) operation, ensuring invalid payloads never reach controllers or databases and consistently return `400 Bad Request` with clear field-level messages.

## 2. Exact Files Owned
- `server/middleware/validateMiddleware.js`
- `server/validators/authValidator.js`
- `server/validators/clubValidator.js`
- `server/validators/eventValidator.js`
- `server/validators/ticketTypeValidator.js`
- `server/validators/registrationValidator.js`
- `server/validators/checkInValidator.js`
- `server/validators/eventQueryValidator.js`

## 3. Validation Rules Implemented
- **`validateMiddleware.js`**: Collects `express-validator` errors (`validationResult(req)`) and forwards an `AppError('Request validation failed.', 400, errors)` to the central error handler.
- **`authValidator.js`**: Name length (2–100), valid email + normalization, minimum 6-char password, self-registration role limited to `attendee`/`organiser`, admin role-update enum (`admin`, `organiser`, `attendee`).
- **`clubValidator.js`**: Required club name (2–100), description (10–1000), category (2–60).
- **`eventValidator.js`**: ISO-8601 date validation for `eventDate` and `registrationDeadline`, custom rule rejecting `registrationDeadline > eventDate`, status enum (`draft`, `published`, `cancelled`).
- **`ticketTypeValidator.js`**: Non-negative `price >= 0`, integer `quantity >= 1`.
- **`registrationValidator.js`**: Required `eventId` and `ticketTypeId`, status enum (`confirmed`, `cancelled`).
- **`checkInValidator.js`**: Required `eventId`, valid `ticketCode` length (4–40), optional `notes` max 300 chars.
- **`eventQueryValidator.js`**: Validates `startDate`/`endDate` ISO dates and rejects `endDate < startDate`, restricts `sortBy` to `['date', 'seatsLeft']`, `order` to `['asc', 'desc']`, `page >= 1`, and `limit` between `1` and `50`.

## 4. Viva Q&A
1. **Why validate requests in middleware before controllers run?** It keeps controllers clean and prevents malformed dates, negative prices, or invalid sort columns from causing database errors.
2. **What HTTP status code is returned when validation fails?** `400 Bad Request` with `{ success: false, message: "Request validation failed.", errors: [...] }`.

## 5. Live Modification Exercise
- Increase `password` minimum length in `authValidator.js` or change max `limit` in `eventQueryValidator.js` from `50` to `25`.
