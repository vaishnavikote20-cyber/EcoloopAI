const mongoose = require('mongoose');

/**
 * User Model
 * 
 * We do NOT store passwords here.
 * Firebase Authentication handles all password logic.
 * We only store the Firebase UID so we can link a Firebase user
 * to their MongoDB profile and item listings.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be under 80 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email address'],
    },

    // Firebase UID — the unique identifier Firebase gives each user after sign-up
    firebaseUID: {
      type: String,
      required: [true, 'Firebase UID is required'],
      unique: true,
    },

    // "student" is the default role. "admin" gets extra privileges.
    role: {
      type: String,
      enum: ['student', 'admin'],
      default: 'student',
    },

    // Optional profile picture URL (from Firebase Storage or any URL)
    photoURL: {
      type: String,
      default: '',
    },

    // Account status managed by administrators
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },

    // Mirrors Firebase email verification state
    emailVerified: {
      type: Boolean,
      default: false,
    },

    // Optional student metadata
    firstName: {
      type: String,
      trim: true,
      default: '',
    },

    lastName: {
      type: String,
      trim: true,
      default: '',
    },

    phone: {
      type: String,
      trim: true,
      default: '',
    },

    usn: {
      type: String,
      trim: true,
      default: '',
    },

    department: {
      type: String,
      trim: true,
      default: '',
    },

    semester: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    // Automatically adds createdAt and updatedAt fields
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
