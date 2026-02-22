const express = require('express');
const router = express.Router();
const recyclablesController = require('../controllers/recyclablesController');
const authMiddleware = require('../middleware/auth');
const { checkRole } = require('../middleware/role');
const { validateCoordinates } = require('../middleware/validation');

// All recyclable routes require authentication
router.use(authMiddleware);

// Declare new recyclable
router.post(
    '/',
    recyclablesController.upload.single('image'),
    validateCoordinates,
    recyclablesController.declareRecyclable
);

// Get recyclables
router.get('/', recyclablesController.getRecyclables);

// Claim a recyclable
router.post('/:id/claim', recyclablesController.claimRecyclable);

// Mark as delivered
router.post('/:id/deliver', recyclablesController.deliverRecyclable);

// Complete trade (marked by original owner)
router.post('/:id/complete', recyclablesController.completeTrade);

// Mark as collected (Scrap Dealer only)
router.post('/:id/collect', checkRole('scrap_dealer'), recyclablesController.collectRecyclable);

module.exports = router;
