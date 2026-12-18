/**
 * Module Owners:
 * - Gongupally Spandana (Event CRUD & Poster upload)
 * - Jayavarapu Navya Sree (GET /api/events query API & CSV attendee stream export)
 */
const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const eventQueryController = require('../controllers/eventQueryController');
const exportController = require('../controllers/exportController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { uploadPosterSingle } = require('../middleware/uploadMiddleware');
const { createEventValidator, updateEventValidator } = require('../validators/eventValidator');
const { eventQueryValidator } = require('../validators/eventQueryValidator');

// Public landing page summary endpoint
router.get('/public', eventController.getPublicEvents);

// Mandatory JWT-protected Query API (Search, Filter, Sort, Pagination) - Owner: Jayavarapu Navya Sree
router.get(
  '/',
  authenticate,
  authorize('admin', 'organiser', 'attendee'),
  eventQueryValidator,
  validateRequest,
  eventQueryController.queryEvents
);

// Mandatory Stream CSV Export - Owner: Jayavarapu Navya Sree
router.get(
  '/:eventId/attendees/export',
  authenticate,
  authorize('admin', 'organiser'),
  exportController.exportEventAttendeesCsv
);

// Event CRUD & Poster Upload - Owner: Gongupally Spandana
router.get('/:id', authenticate.optional, eventController.getEventById);
router.post('/', authenticate, authorize('admin', 'organiser'), createEventValidator, validateRequest, eventController.createEvent);
router.put('/:id', authenticate, authorize('admin', 'organiser'), updateEventValidator, validateRequest, eventController.updateEvent);
router.delete('/:id', authenticate, authorize('admin', 'organiser'), eventController.deleteEvent);
router.post(
  '/:id/poster',
  authenticate,
  authorize('admin', 'organiser'),
  uploadPosterSingle,
  eventController.uploadEventPoster
);

module.exports = router;
