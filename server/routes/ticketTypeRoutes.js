/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 */
const express = require('express');
const router = express.Router();
const ticketTypeController = require('../controllers/ticketTypeController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createTicketTypeValidator, updateTicketTypeValidator } = require('../validators/ticketTypeValidator');

router.get('/', ticketTypeController.getTicketTypes);
router.get('/:id', ticketTypeController.getTicketTypeById);
router.post('/', authenticate, authorize('admin', 'organiser'), createTicketTypeValidator, validateRequest, ticketTypeController.createTicketType);
router.put('/:id', authenticate, authorize('admin', 'organiser'), updateTicketTypeValidator, validateRequest, ticketTypeController.updateTicketType);
router.delete('/:id', authenticate, authorize('admin', 'organiser'), ticketTypeController.deleteTicketType);

module.exports = router;
