/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 */
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { registerValidator, loginValidator, updateProfileValidator } = require('../validators/authValidator');

router.post('/register', registerValidator, validateRequest, authController.register);
router.post('/login', loginValidator, validateRequest, authController.login);
router.get('/me', authenticate, authController.getMe);
router.put('/profile', authenticate, updateProfileValidator, validateRequest, authController.updateProfile);

module.exports = router;
