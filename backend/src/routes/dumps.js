const express = require('express');
const router = express.Router();
const dumpsController = require('../controllers/dumpsController');
const authMiddleware = require('../middleware/auth');
const { checkRole } = require('../middleware/role');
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

// Resolve dump (Sanitation Service only)
router.post('/:id/resolve', checkRole('sanitation_service'), dumpsController.resolveDump);
router.post('/bulk-resolve', checkRole('sanitation_service'), dumpsController.bulkResolveDumps);

module.exports = router;
