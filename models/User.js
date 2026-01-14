const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['student', 'admin', 'tg', 'hod'],
    required: true
  },
  department: {
    type: String,
    required: false // Changed to false to make it optional for all roles
  },
  semester: {
    type: Number,
    required: false
  },
  section: {
    type: String,
    required: false
  },
  enrollmentNumber: {
    type: String,
    required: function () {
      return this.role === 'student';
    },
    sparse: true
  },
  status: {
    type: String,
    enum: ['active', 'inactive'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function (next) {
  // Skip if password not modified or already hashed from OTP flow
  if (!this.isModified('password')) return next();
  if (this.$locals && this.$locals.skipPasswordHash) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    return await bcrypt.compare(candidatePassword, this.password);
  } catch (error) {
    throw error;
  }
};

module.exports = mongoose.model('User', userSchema); 