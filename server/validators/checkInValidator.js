/**
 * Module Owner: Gunukuntla Srisanth Reddy (Validation)
 */
const { body, param } = require('express-validator');

const createCheckInValidator = [
  body('eventId').notEmpty().withMessage('eventId is required.'),
  body('ticketCode').trim().isLength({ min: 4, max: 120 }).withMessage('Valid ticketCode or QR payload is required.'),
  body('notes').optional().trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters.'),
];

const updateCheckInValidator = [
  param('id').notEmpty().withMessage('Check-in ID is required.'),
  body('notes').trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters.'),
];

module.exports = { createCheckInValidator, updateCheckInValidator };
