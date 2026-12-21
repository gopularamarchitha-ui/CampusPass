/**
 * Module Owner: Gunukuntla Srisanth Reddy (Validation)
 */
const { body, param } = require('express-validator');

const createEventValidator = [
  body('clubId').notEmpty().withMessage('clubId is required.'),
  body('title').trim().isLength({ min: 3, max: 140 }).withMessage('Event title must be 3 to 140 characters.'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters.'),
  body('category').trim().isLength({ min: 2, max: 60 }).withMessage('Category is required.'),
  body('venue').trim().isLength({ min: 2, max: 140 }).withMessage('Venue is required.'),
  body('eventDate')
    .isISO8601()
    .withMessage('eventDate must be a valid ISO-8601 date/time string.'),
  body('registrationDeadline')
    .isISO8601()
    .withMessage('registrationDeadline must be a valid ISO-8601 date/time string.')
    .custom((deadline, { req }) => {
      if (new Date(deadline).getTime() > new Date(req.body.eventDate).getTime()) {
        throw new Error('registrationDeadline cannot be after eventDate.');
      }
      return true;
    }),
  body('status')
    .optional()
    .isIn(['draft', 'published', 'cancelled'])
    .withMessage('Status must be draft, published, or cancelled.'),
];

const updateEventValidator = [
  param('id').notEmpty().withMessage('Event ID is required.'),
  body('clubId').optional().notEmpty().withMessage('clubId cannot be empty.'),
  body('title').optional().trim().isLength({ min: 3, max: 140 }).withMessage('Event title must be 3 to 140 characters.'),
  body('description')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters.'),
  body('category').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Category must be 2 to 60 characters.'),
  body('venue').optional().trim().isLength({ min: 2, max: 140 }).withMessage('Venue must be 2 to 140 characters.'),
  body('eventDate').optional().isISO8601().withMessage('eventDate must be a valid ISO-8601 date.'),
  body('registrationDeadline').optional().isISO8601().withMessage('registrationDeadline must be a valid ISO-8601 date.'),
  body('status').optional().isIn(['draft', 'published', 'cancelled']).withMessage('Invalid event status.'),
];

module.exports = { createEventValidator, updateEventValidator };
