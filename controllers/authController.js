const User = require('../models/User');
const OTP = require('../models/OTP');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sendEmail, emailTemplates } = require('../utils/emailService');

// Generate JWT Token
const generateToken = (userId) => {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });
};

// Generate 6-digit OTP
const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// @desc    Send OTP for registration
// @route   POST /api/auth/send-otp
// @access  Public
exports.sendOTP = async (req, res) => {
    try {
        const { fullName, enrollmentNumber, email, password } = req.body;

        // Validate required fields
        if (!fullName || !enrollmentNumber || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if user already exists
        const userExists = await User.findOne({ $or: [{ email }, { enrollmentNumber }] });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email or enrollment number'
            });
        }

        // Delete any existing OTP for this email
        await OTP.deleteMany({ email });

        // Generate OTP
        const otp = generateOTP();

        // Hash password before storing
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create OTP record
        await OTP.create({
            email,
            otp,
            fullName,
            enrollmentNumber,
            password: hashedPassword
        });

        // Send OTP email
        const emailResult = await sendEmail(
            email,
            emailTemplates.otpVerification(fullName, otp)
        );

        // Log email failure but don't block registration - OTP is already saved
        if (!emailResult.success && !emailResult.skipped) {
            console.error('Email sending failed:', emailResult.error);
        }

        res.status(200).json({
            success: true,
            message: emailResult.success || emailResult.skipped
                ? 'Verification code sent to your email'
                : 'Registration initiated. Please use resend OTP if you did not receive the email.',
            emailSent: emailResult.success || emailResult.skipped,
            email: email
        });
    } catch (error) {
        console.error('Send OTP error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Verify OTP and complete registration
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: 'Email and OTP are required'
            });
        }

        // Find OTP record
        const otpRecord = await OTP.findOne({ email, otp });

        if (!otpRecord) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or expired verification code'
            });
        }

        // Check if user already exists
        const userExists = await User.findOne({
            $or: [{ email }, { enrollmentNumber: otpRecord.enrollmentNumber }]
        });
        if (userExists) {
            await OTP.deleteMany({ email });
            return res.status(400).json({
                success: false,
                message: 'User already exists'
            });
        }

        // Create user - password is already hashed
        const user = new User({
            fullName: otpRecord.fullName,
            enrollmentNumber: otpRecord.enrollmentNumber,
            email: otpRecord.email,
            password: otpRecord.password,
            role: 'student'
        });

        // Mark password as already hashed to skip pre-save hook
        user.isNew = true;
        user.$locals = { skipPasswordHash: true };

        // Save with validation but skip password hashing
        await user.save({ validateBeforeSave: true });

        // Delete OTP records
        await OTP.deleteMany({ email });

        // Generate token
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                enrollmentNumber: user.enrollmentNumber,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Resend OTP
// @route   POST /api/auth/resend-otp
// @access  Public
exports.resendOTP = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Find existing OTP record
        const existingOTP = await OTP.findOne({ email });

        if (!existingOTP) {
            return res.status(400).json({
                success: false,
                message: 'No pending registration found. Please register again.'
            });
        }

        // Delete old OTP
        await OTP.deleteMany({ email });

        // Generate new OTP
        const otp = generateOTP();

        // Create new OTP record
        await OTP.create({
            email: existingOTP.email,
            otp,
            fullName: existingOTP.fullName,
            enrollmentNumber: existingOTP.enrollmentNumber,
            password: existingOTP.password
        });

        // Send OTP email
        await sendEmail(
            email,
            emailTemplates.otpVerification(existingOTP.fullName, otp)
        );

        res.status(200).json({
            success: true,
            message: 'New verification code sent'
        });
    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Register user directly (no OTP)
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        const { fullName, enrollmentNumber, email, password } = req.body;

        // Validate required fields
        if (!fullName || !enrollmentNumber || !email || !password) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Check if user already exists
        const userExists = await User.findOne({ $or: [{ email }, { enrollmentNumber }] });
        if (userExists) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email or enrollment number'
            });
        }

        // Create user
        const user = await User.create({
            fullName,
            enrollmentNumber,
            email,
            password,
            role: 'student'
        });

        // Generate token
        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            message: 'Registration successful',
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                enrollmentNumber: user.enrollmentNumber,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Sign in user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        if (user.status !== 'active') {
            return res.status(401).json({
                success: false,
                message: 'Your account is inactive'
            });
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            token,
            user: {
                id: user._id,
                fullName: user.fullName,
                email: user.email,
                enrollmentNumber: user.enrollmentNumber,
                role: user.role,
                status: user.status
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'An error occurred during login'
        });
    }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'An error occurred'
        });
    }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
exports.getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('fullName enrollmentNumber email');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            user: {
                fullName: user.fullName,
                enrollmentNumber: user.enrollmentNumber || '',
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'An error occurred'
        });
    }
};

// @desc    Change password
// @route   POST /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Both passwords are required'
            });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isMatch = await user.comparePassword(currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'An error occurred'
        });
    }
};

// @desc    TG Login
// @route   POST /api/tg/login
// @access  Public
exports.tgLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email, role: 'tg', status: 'active' });

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        const token = generateToken(user._id);
        res.json({
            success: true,
            token,
            user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc    Verify TG Token
// @route   GET /api/tg/verify
// @access  Private
exports.verify = async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ success: false });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id);

        if (!user || user.role !== 'tg' || user.status !== 'active') {
            return res.status(401).json({ success: false });
        }

        res.json({
            success: true,
            user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role }
        });
    } catch (error) {
        res.status(401).json({ success: false });
    }
};
