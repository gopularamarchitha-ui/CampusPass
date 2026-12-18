/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 */
const { body, param } = require('express-validator');

const createRegistrationValidator = [
  body('eventId').notEmpty().withMessage('eventId is required.'),
  body('ticketTypeId').notEmpty().withMessage('ticketTypeId is required.'),
];

const updateRegistrationValidator = [
  param('id').notEmpty().withMessage('Registration ID is required.'),
  body('status').optional().isIn(['confirmed', 'cancelled']).withMessage('Status must be confirmed or cancelled.'),
  body('ticketTypeId').optional().notEmpty().withMessage('ticketTypeId cannot be empty.'),
];

module.exports = { createRegistrationValidator, updateRegistrationValidator };
