
const mongoose = require('mongoose');
const User = require('../models/User');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { readStore } = require('../utils/localStore');

/**
 * verifyToken Middleware
 *
 * Verifies Firebase ID Tokens and attaches
 * authenticated user + role/status to req.user.
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = authHeader.substring(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Invalid authorization token format.',
      });
    }

    const admin = getFirebaseAdmin();

    if (!admin) {
      return res.status(503).json({
        success: false,
        message: 'Firebase Admin SDK is not configured on the server.',
      });
    }

    // Verify Firebase ID token
    const decoded = await admin.auth().verifyIdToken(token);

    let role = 'student';
    let status = 'active';
    let name =
      decoded.name ||
      decoded.email?.split('@')[0] ||
      'Student';

    const adminEmails = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);

    // Get user details from MongoDB or local storage
    if (mongoose.connection.readyState === 1) {
      const dbUser = await User.findOne({
        firebaseUID: decoded.uid,
      }).lean();

      if (dbUser) {
        role = dbUser.role || 'student';
        status = dbUser.status || 'active';
        name = dbUser.name || name;
      } else if (
        decoded.email &&
        adminEmails.includes(decoded.email.toLowerCase())
      ) {
        role = 'admin';
      }
    } else {
      const store = readStore();

      const localUser = store.users.find(
        (user) => user.firebaseUID === decoded.uid
      );

      if (localUser) {
        role = localUser.role || 'student';
        status = localUser.status || 'active';
        name = localUser.name || name;
      } else if (
        decoded.email &&
        adminEmails.includes(decoded.email.toLowerCase())
      ) {
        role = 'admin';
      }
    }

    // Check suspended account
    if (status === 'suspended') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended by an administrator.',
      });
    }

    // Attach authenticated user
    req.user = {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      name,
      role,
      status,
    };

    return next();

  } catch (error) {
    // Diagnostic logging - never log the actual token
    console.error('verifyToken error:', {
      code: error.code || 'UNKNOWN_ERROR',
      message: error.message || 'Unknown authentication error',
    });

    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please sign in again.',
    });
  }
};

/**
 * requireAdmin Middleware
 *
 * Enforces administrator role on the backend.
 */
const requireAdmin = (req, res, next) => {
  if (req.user?.role === 'admin') {
    return next();
  }

  return res.status(403).json({
    success: false,
    message: 'Access denied. Administrator privileges required.',
  });
};

module.exports = {
  verifyToken,
  requireAdmin,
};
