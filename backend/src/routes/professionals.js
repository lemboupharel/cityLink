const express = require('express');
const router = express.Router();
const professionalsController = require('../controllers/professionalsController');
const authMiddleware = require('../middleware/auth');
const { checkRole } = require('../middleware/role');

// All professional routes require authentication
router.use(authMiddleware);

// Upgrade / Register routes
router.post('/upgrade/scrap-dealer', professionalsController.upgradeToScrapDealer);
router.post('/upgrade/sanitation-service', professionalsController.upgradeToSanitationService);

// Dashboard stats (Role restricted)
router.get('/stats/scrap-dealer', checkRole('scrap_dealer'), professionalsController.getScrapDealerStats);
router.get('/stats/sanitation-service', checkRole('sanitation_service'), professionalsController.getSanitationStats);

// Publicly visible professional data
router.get('/scrap-dealers', professionalsController.getScrapDealers);

module.exports = router;
