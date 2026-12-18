/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 */
const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { updateRoleValidator } = require('../validators/authValidator');

router.use(authenticate);

router.get('/stats/overview', authorize('admin'), userController.getSystemStats);
router.get('/', authorize('admin'), userController.getAllUsers);
router.get('/:id', authorize('admin', 'organiser', 'attendee'), userController.getUserById);
router.put('/:id/role', authorize('admin'), updateRoleValidator, validateRequest, userController.updateUserRole);

module.exports = router;
