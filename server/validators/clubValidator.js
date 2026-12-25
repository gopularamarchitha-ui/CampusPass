/**
 * Module Owner: Gunukuntla Srisanth Reddy (Validation)
 */
const { body, param } = require('express-validator');

const createClubValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Club name must be 2 to 100 characters.'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10 to 1000 characters.'),
  body('category').trim().isLength({ min: 2, max: 60 }).withMessage('Category must be 2 to 60 characters.'),
  body('organiserId').optional().notEmpty().withMessage('Organiser ID cannot be empty.'),
];

const updateClubValidator = [
  param('id').notEmpty().withMessage('Club ID is required.'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Club name must be 2 to 100 characters.'),
  body('description').optional().trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10 to 1000 characters.'),
  body('category').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Category must be 2 to 60 characters.'),
  body('organiserId').optional().notEmpty().withMessage('Organiser ID cannot be empty.'),
];

module.exports = { createClubValidator, updateClubValidator };
