/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 */
const express = require('express');
const router = express.Router();
const registrationController = require('../controllers/registrationController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createRegistrationValidator, updateRegistrationValidator } = require('../validators/registrationValidator');

router.use(authenticate);

router.get('/', authorize('admin', 'organiser', 'attendee'), registrationController.getRegistrations);
router.get('/:id', authorize('admin', 'organiser', 'attendee'), registrationController.getRegistrationById);
router.get('/:id/ticket-pdf', authorize('admin', 'organiser', 'attendee'), registrationController.downloadTicketPdf);
router.post('/', authorize('attendee'), createRegistrationValidator, validateRequest, registrationController.createRegistration);
router.post('/:id/resend-email', authorize('admin', 'organiser', 'attendee'), registrationController.resendTicketEmail);
router.put('/:id', authorize('admin', 'organiser', 'attendee'), updateRegistrationValidator, validateRequest, registrationController.updateRegistration);
router.delete('/:id', authorize('admin', 'organiser', 'attendee'), registrationController.deleteRegistration);

module.exports = router;
