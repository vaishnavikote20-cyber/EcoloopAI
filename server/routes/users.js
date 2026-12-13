const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const User    = require('../models/User');
const { verifyToken, requireAdmin } = require('../middleware/verifyToken');

let fallbackUsers = [
  {
    _id: 'user_001',
    name: 'Rohan Mehta',
    email: 'rohan@college.edu',
    firebaseUID: 'dev-user-001',
    role: 'student',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'user_002',
    name: 'Priya Sharma',
    email: 'priya@college.edu',
    firebaseUID: 'dev-user-002',
    role: 'student',
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'user_admin',
    name: 'Campus Admin',
    email: 'admin@college.edu',
    firebaseUID: 'dev-admin-001',
    role: 'admin',
    createdAt: new Date().toISOString(),
  },
];

const isDbActive = () => mongoose.connection.readyState === 1;

// ═══════════════════════════════════════════════════════════
//  POST /api/users/register
// ═══════════════════════════════════════════════════════════
router.post('/register', verifyToken, async (req, res) => {
  try {
    const { name, email, photoURL } = req.body;
    const uid = req.user.uid;

    if (isDbActive()) {
      const existing = await User.findOne({ firebaseUID: uid });
      if (existing) return res.json({ success: true, data: existing });

      const user = await User.create({ name, email, firebaseUID: uid, photoURL: photoURL || '' });
      return res.status(201).json({ success: true, message: 'Profile created!', data: user });
    }

    let existing = fallbackUsers.find(u => u.firebaseUID === uid || u.email === email);
    if (!existing) {
      existing = {
        _id: 'user_' + Date.now(),
        name: name || req.user.name || 'Student User',
        email: email || req.user.email,
        firebaseUID: uid,
        role: email?.includes('admin') ? 'admin' : 'student',
        createdAt: new Date().toISOString(),
      };
      fallbackUsers.push(existing);
    }

    res.status(201).json({ success: true, message: 'Profile ready!', data: existing });
  } catch (error) {
    console.error('POST /api/users/register error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET  /api/users/me
// ═══════════════════════════════════════════════════════════
router.get('/me', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;

    if (isDbActive()) {
      const user = await User.findOne({ firebaseUID: uid }).lean();
      if (user) return res.json({ success: true, data: user });
    }

    let user = fallbackUsers.find(u => u.firebaseUID === uid || u.email === req.user.email);
    if (!user) {
      user = {
        _id: 'user_' + Date.now(),
        name: req.user.name || 'Student User',
        email: req.user.email || 'student@college.edu',
        firebaseUID: uid,
        role: req.user.email?.includes('admin') ? 'admin' : 'student',
        createdAt: new Date().toISOString(),
      };
      fallbackUsers.push(user);
    }

    res.json({ success: true, data: user });
  } catch (error) {
    console.error('GET /api/users/me error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET  /api/users (Admin / Moderation)
// ═══════════════════════════════════════════════════════════
router.get('/', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      const users = await User.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: users, total: users.length });
    }
    res.json({ success: true, data: fallbackUsers, total: fallbackUsers.length });
  } catch (error) {
    console.error('GET /api/users error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
