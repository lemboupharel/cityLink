const express = require('express');
const router = express.Router();
const dumpsController = require('../controllers/dumpsController');
const authMiddleware = require('../middleware/auth');
const { validateCoordinates } = require('../middleware/validation');

// All dump routes require authentication
router.use(authMiddleware);

// Report new dump
router.post(
    '/',
    dumpsController.upload.single('image'),
    validateCoordinates,
    dumpsController.reportDump
);

// Verify existing dump
router.post(
    '/:id/verify',
    dumpsController.upload.single('image'),
    validateCoordinates,
    dumpsController.verifyDump
);

// Get dumps within radius
router.get('/nearby', dumpsController.getDumps);

// Get all dumps
router.get('/', dumpsController.getAllDumps);

module.exports = router;
