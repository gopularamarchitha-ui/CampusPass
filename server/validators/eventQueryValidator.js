/**
 * Module Owner: Jayavarapu Navya Sree (Event Query API, CSV Export & Integration)
 */
const { query } = require('express-validator');

const eventQueryValidator = [
  query('search').optional().trim().isLength({ max: 120 }).withMessage('Search query too long.'),
  query('club').optional().trim().notEmpty().withMessage('Club filter cannot be empty.'),
  query('category').optional().trim().isLength({ max: 60 }).withMessage('Category filter too long.'),
  query('startDate').optional().isISO8601().withMessage('startDate must be a valid ISO date (YYYY-MM-DD).'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('endDate must be a valid ISO date (YYYY-MM-DD).')
    .custom((endDate, { req }) => {
      if (req.query.startDate && new Date(endDate).getTime() < new Date(req.query.startDate).getTime()) {
        throw new Error('endDate cannot be earlier than startDate.');
      }
      return true;
    }),
  query('status').optional().isIn(['draft', 'published', 'cancelled']).withMessage('Invalid status filter.'),
  query('sortBy').optional().isIn(['date', 'seatsLeft']).withMessage('sortBy must be date or seatsLeft.'),
  query('order').optional().isIn(['asc', 'desc']).withMessage('order must be asc or desc.'),
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer >= 1.'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be between 1 and 50.'),
];

module.exports = { eventQueryValidator };
