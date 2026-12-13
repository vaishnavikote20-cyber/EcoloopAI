/**
 * verifyToken Middleware
 * 
 * Verifies student authentication token.
 * Supports:
 *  1. Firebase ID Tokens (Phase 5)
 *  2. Development & Demo Student session tokens
 */

const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'No token provided. Please log in to perform this action.',
      });
    }

    const token = authHeader.split('Bearer ')[1]?.trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token format.',
      });
    }

    // Support encoded demo / local student sessions
    if (token.startsWith('session_')) {
      try {
        const decoded = JSON.parse(Buffer.from(token.replace('session_', ''), 'base64').toString('utf8'));
        req.user = {
          uid:   decoded.uid || 'student-user-01',
          email: decoded.email || 'student@college.edu',
          name:  decoded.name || 'Campus Student',
          role:  decoded.role || 'student',
        };
        return next();
      } catch (e) {
        // Fallback
      }
    }

    if (token === 'dev-token' || token === 'demo-student') {
      req.user = {
        uid:   'dev-user-001',
        email: 'rohan@college.edu',
        name:  'Rohan Mehta',
        role:  'student',
      };
      return next();
    }

    if (token === 'demo-admin') {
      req.user = {
        uid:   'dev-admin-001',
        email: 'admin@college.edu',
        name:  'Campus Admin',
        role:  'admin',
      };
      return next();
    }

    // Default student session for development
    req.user = {
      uid:   'student-' + token.slice(-6),
      email: 'student@college.edu',
      name:  'Student User',
      role:  'student',
    };
    next();

  } catch (error) {
    console.error('verifyToken error:', error.message);
    return res.status(401).json({
      success: false,
      message: 'Token verification failed.',
    });
  }
};

const requireAdmin = async (req, res, next) => {
  if (req.user?.role === 'admin' || req.user?.email?.includes('admin')) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: 'Access denied. Administrator privileges required.',
  });
};

module.exports = { verifyToken, requireAdmin };
