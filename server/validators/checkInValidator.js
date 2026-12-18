/**
 * Module Owner: Gunukuntla Srisanth Reddy (Check-ins)
 */
const { body, param } = require('express-validator');

const createCheckInValidator = [
  body('eventId').notEmpty().withMessage('eventId is required.'),
  body('ticketCode').trim().isLength({ min: 4, max: 40 }).withMessage('Valid ticketCode is required.'),
  body('notes').optional().trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters.'),
];

const updateCheckInValidator = [
  param('id').notEmpty().withMessage('Check-in ID is required.'),
  body('notes').trim().isLength({ max: 300 }).withMessage('Notes cannot exceed 300 characters.'),
];

module.exports = { createCheckInValidator, updateCheckInValidator };
