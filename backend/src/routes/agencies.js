const express = require('express');
const router = express.Router();
const agenciesController = require('../controllers/agenciesController');
const authMiddleware = require('../middleware/auth');

// Get all agencies (public, but with auth for consistency)
router.get('/', authMiddleware, agenciesController.getAgencies);

// Get nearby agencies
router.get('/nearby', authMiddleware, agenciesController.getNearbyAgencies);

module.exports = router;
