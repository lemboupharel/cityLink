const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { validateUsername, validatePin } = require('../middleware/validation');

// Public routes
router.post('/register', validateUsername, validatePin, authController.register);
router.post('/login', validatePin, authController.login);

// Protected routes
router.get('/profile', authMiddleware, authController.getProfile);

module.exports = router;
