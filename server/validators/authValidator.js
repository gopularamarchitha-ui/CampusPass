/**
 * Module Owner: Gunukuntla Srisanth Reddy (Validation)
 */
const { body, param } = require('express-validator');

const EMAIL_NORMALIZE_OPTIONS = {
  gmail_remove_dots: false,
  gmail_remove_subaddress: false,
};

const registerValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters.'),
  body('email').trim().isEmail().withMessage('Please provide a valid email address.').normalizeEmail(EMAIL_NORMALIZE_OPTIONS),
  body('password')
    .isLength({ min: 6, max: 128 })
    .withMessage('Password must be at least 6 characters long.'),
  body('role')
    .optional()
    .isIn(['attendee', 'organiser'])
    .withMessage('Self-registration role must be attendee or organiser.'),
  body('studentId').optional({ values: 'falsy' }).trim().isLength({ max: 40 }).withMessage('Student ID is too long.'),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }).withMessage('Department is too long.'),
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Valid email is required.').normalizeEmail(EMAIL_NORMALIZE_OPTIONS),
  body('password').notEmpty().withMessage('Password is required.'),
];

const updateRoleValidator = [
  param('id').notEmpty().withMessage('User ID is required.'),
  body('role')
    .isIn(['admin', 'organiser', 'attendee'])
    .withMessage('Role must be admin, organiser, or attendee.'),
];

const updateProfileValidator = [
  body('name').optional().trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters.'),
  body('studentId').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('department').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
];

const googleAuthValidator = [
  body('credential').trim().notEmpty().withMessage('Google credential token is required.'),
  body('role')
    .optional()
    .isIn(['attendee', 'organiser'])
    .withMessage('Self-registration role must be attendee or organiser.'),
];

module.exports = {
  registerValidator,
  loginValidator,
  updateRoleValidator,
  updateProfileValidator,
  googleAuthValidator,
};
