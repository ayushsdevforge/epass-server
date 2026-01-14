const express = require('express');
const router = express.Router();
const {
    register,
    login,
    getMe,
    changePassword,
    getUserProfile,
    sendOTP,
    verifyOTP,
    resendOTP
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// Public routes - OTP based registration
router.post('/send-otp', sendOTP);
router.post('/verify-otp', verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/register', register);
router.post('/login', login);

// Protected routes
router.get('/me', protect, getMe);
router.get('/profile', protect, getUserProfile);
router.post('/change-password', protect, changePassword);

module.exports = router;