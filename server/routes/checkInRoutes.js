/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 */
const express = require('express');
const router = express.Router();
const checkInController = require('../controllers/checkInController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createCheckInValidator, updateCheckInValidator } = require('../validators/checkInValidator');

router.use(authenticate);
router.use(authorize('admin', 'organiser'));

router.get('/', checkInController.getCheckIns);
router.get('/stats/:eventId', checkInController.getEventCheckInStats);
router.get('/:id', checkInController.getCheckInById);
router.post('/', createCheckInValidator, validateRequest, checkInController.createCheckIn);
router.put('/:id', updateCheckInValidator, validateRequest, checkInController.updateCheckIn);
router.delete('/:id', checkInController.deleteCheckIn);

module.exports = router;
