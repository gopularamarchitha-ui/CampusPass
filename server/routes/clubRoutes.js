/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 */
const express = require('express');
const router = express.Router();
const clubController = require('../controllers/clubController');
const authenticate = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const validateRequest = require('../middleware/validateMiddleware');
const { createClubValidator, updateClubValidator } = require('../validators/clubValidator');

router.get('/', authenticate.optional, clubController.getClubs);
router.get('/:id', clubController.getClubById);
router.post('/', authenticate, authorize('admin', 'organiser'), createClubValidator, validateRequest, clubController.createClub);
router.put('/:id', authenticate, authorize('admin', 'organiser'), updateClubValidator, validateRequest, clubController.updateClub);
router.delete('/:id', authenticate, authorize('admin', 'organiser'), clubController.deleteClub);

module.exports = router;
