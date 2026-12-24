// Module 2: Authentication
const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validate, registerRules, loginRules } = require('../middleware/validate');

const router = express.Router();

// Public routes (rate-limited in app.js)
router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);

// Needs a valid token
router.get('/me', protect, getMe);

module.exports = router;
