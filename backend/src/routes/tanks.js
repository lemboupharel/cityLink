const express = require('express');
const router = express.Router();
const tanksController = require('../controllers/tanksController');
const authMiddleware = require('../middleware/auth');
const { validateCoordinates } = require('../middleware/validation');

// All tank routes require authentication
router.use(authMiddleware);

// Report new tank
router.post(
    '/',
    tanksController.upload.single('image'),
    validateCoordinates,
    tanksController.reportTank
);

// Get tanks within radius
router.get('/nearby', tanksController.getTanks);

// Get all tanks
router.get('/', tanksController.getAllTanks);

// Update tank status
router.patch('/:id/status', tanksController.updateTankStatus);

module.exports = router;
