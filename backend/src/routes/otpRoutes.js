const express = require('express');
const router = express.Router();
const { createOtp, verifyOtp } = require('../controllers/otpController');

// POST /api/otp/generate
router.post('/generate', createOtp);

// POST /api/otp/verify
router.post('/verify', verifyOtp);

module.exports = router;