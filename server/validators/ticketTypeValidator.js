/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 */
const { body, param } = require('express-validator');

const createTicketTypeValidator = [
  body('eventId').notEmpty().withMessage('eventId is required.'),
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Ticket type name must be 2 to 80 characters.'),
  body('description').optional().trim().isLength({ max: 300 }).withMessage('Description max 300 characters.'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be 0 or a positive number.'),
  body('quantity').isInt({ min: 1, max: 100000 }).withMessage('Quantity must be an integer >= 1.'),
];

const updateTicketTypeValidator = [
  param('id').notEmpty().withMessage('Ticket type ID is required.'),
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Ticket type name must be 2 to 80 characters.'),
  body('description').optional().trim().isLength({ max: 300 }),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be 0 or a positive number.'),
  body('quantity').optional().isInt({ min: 1, max: 100000 }).withMessage('Quantity must be an integer >= 1.'),
];

module.exports = { createTicketTypeValidator, updateTicketTypeValidator };
