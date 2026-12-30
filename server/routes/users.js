const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const { verifyToken, requireAdmin } = require('../middleware/verifyToken');
const { readStore, writeStore, makeId } = require('../utils/localStore');

const isDbActive = () => mongoose.connection.readyState === 1;

const isConfiguredAdminEmail = (email) => {
  if (!email) return false;
  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes(email.toLowerCase());
};

// GET /api/users/admin-status
router.get('/admin-status', async (req, res) => {
  try {
    if (isDbActive()) {
      const adminCount = await User.countDocuments({ role: 'admin' });
      return res.json({ success: true, data: { hasAdmin: adminCount > 0 } });
    }
    const { users } = readStore();
    return res.json({ success: true, data: { hasAdmin: users.some((u) => u.role === 'admin') } });
  } catch (error) {
    console.error('GET /api/users/admin-status error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// POST /api/users/claim-admin
router.post('/claim-admin', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const email = (req.user.email || '').toLowerCase();
    const name = (req.body.name || req.user.name || 'Campus Administrator').trim();

    if (isDbActive()) {
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount > 0) {
        return res.status(403).json({
          success: false,
          message: 'Administrator access has already been claimed. Please sign in normally.',
        });
      }
      let user = await User.findOne({ firebaseUID: uid });
      if (user) {
        user.role = 'admin';
        user.emailVerified = req.user.emailVerified;
        await user.save();
      } else {
        user = await User.create({
          name, email, firebaseUID: uid, role: 'admin',
          emailVerified: req.user.emailVerified, status: 'active',
        });
      }
      return res.status(201).json({
        success: true,
        message: 'Administrator access claimed successfully! Setup form is now locked.',
        data: user,
      });
    }

    const store = readStore();
    if (store.users.some((u) => u.role === 'admin')) {
      return res.status(403).json({
        success: false,
        message: 'Administrator access has already been claimed. Please sign in normally.',
      });
    }
    let user = store.users.find((u) => u.firebaseUID === uid);
    if (user) {
      user.role = 'admin';
      user.emailVerified = req.user.emailVerified;
    } else {
      user = {
        _id: makeId('user'), name, email, firebaseUID: uid, role: 'admin',
        emailVerified: req.user.emailVerified, status: 'active',
        createdAt: new Date().toISOString(),
      };
      store.users.unshift(user);
    }
    writeStore(store);
    return res.status(201).json({
      success: true,
      message: 'Administrator access claimed successfully! Setup form is now locked.',
      data: user,
    });
  } catch (error) {
    console.error('POST /api/users/claim-admin error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// POST /api/users/register
router.post('/register', verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const email = (req.user.email || req.body.email || '').toLowerCase();
    const firstName = (req.body.firstName || '').trim();
    const lastName = (req.body.lastName || '').trim();
    const fullName = `${firstName} ${lastName}`.trim();
    const name = (req.body.name || fullName || req.user.name || email.split('@')[0] || 'Student').trim();
    const photoURL = req.body.photoURL || '';
    const phone = (req.body.phone || '').trim();
    const usn = (req.body.usn || '').trim().toUpperCase();
    const department = (req.body.department || '').trim();
    const semester = (req.body.semester || '').trim();

    if (isDbActive()) {
      let user = await User.findOne({ firebaseUID: uid });
      if (user) {
        user.emailVerified = req.user.emailVerified;
        if (name) user.name = name;
        if (firstName) user.firstName = firstName;
        if (lastName) user.lastName = lastName;
        if (phone) user.phone = phone;
        if (usn) user.usn = usn;
        if (department) user.department = department;
        if (semester) user.semester = semester;
        await user.save();
        return res.json({ success: true, data: user });
      }

      const role = isConfiguredAdminEmail(email) ? 'admin' : 'student';
      user = await User.create({
        name, firstName, lastName, phone, email, firebaseUID: uid,
        role, photoURL, usn, department, semester,
        emailVerified: req.user.emailVerified, status: 'active',
      });
      return res.status(201).json({ success: true, message: 'Profile created!', data: user });
    }

    const store = readStore();
    let user = store.users.find((u) => u.firebaseUID === uid);
    if (user) {
      Object.assign(user, { name, firstName, lastName, phone, usn, department, semester, emailVerified: req.user.emailVerified });
      writeStore(store);
      return res.json({ success: true, data: user });
    }
    const role = isConfiguredAdminEmail(email) ? 'admin' : 'student';
    user = {
      _id: makeId('user'), name, firstName, lastName, phone, email, firebaseUID: uid,
      role, photoURL, usn, department, semester,
      emailVerified: req.user.emailVerified, status: 'active',
      createdAt: new Date().toISOString(),
    };
    store.users.unshift(user);
    writeStore(store);
    return res.status(201).json({ success: true, message: 'Profile created!', data: user });
  } catch (error) {
    console.error('POST /api/users/register error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/users/me
router.get('/me', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      let user = await User.findOne({ firebaseUID: req.user.uid });
      if (!user) {
        const role = isConfiguredAdminEmail(req.user.email) ? 'admin' : 'student';
        user = await User.create({
          name: req.user.name || req.user.email?.split('@')[0] || 'Student',
          email: req.user.email,
          firebaseUID: req.user.uid,
          role,
          emailVerified: req.user.emailVerified,
          status: 'active',
        });
      } else if (user.emailVerified !== req.user.emailVerified) {
        user.emailVerified = req.user.emailVerified;
        await user.save();
      }
      return res.json({ success: true, data: user });
    }

    const store = readStore();
    let user = store.users.find((u) => u.firebaseUID === req.user.uid);
    if (!user) {
      const role = isConfiguredAdminEmail(req.user.email) ? 'admin' : 'student';
      user = {
        _id: makeId('user'),
        name: req.user.name || req.user.email?.split('@')[0] || 'Student',
        email: req.user.email,
        firebaseUID: req.user.uid,
        role,
        emailVerified: req.user.emailVerified,
        status: 'active',
        createdAt: new Date().toISOString(),
      };
      store.users.unshift(user);
      writeStore(store);
    }
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('GET /api/users/me error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// PUT /api/users/me
router.put('/me', verifyToken, async (req, res) => {
  try {
    const updates = {};
    if (req.body.name) updates.name = String(req.body.name).trim();
    if (req.body.photoURL !== undefined) updates.photoURL = String(req.body.photoURL);
    if (req.body.usn !== undefined) updates.usn = String(req.body.usn).trim();
    if (req.body.department !== undefined) updates.department = String(req.body.department).trim();

    if (isDbActive()) {
      const user = await User.findOneAndUpdate({ firebaseUID: req.user.uid }, { $set: updates }, { new: true, runValidators: true });
      if (!user) return res.status(404).json({ success: false, message: 'User profile not found.' });
      return res.json({ success: true, data: user });
    }

    const store = readStore();
    const user = store.users.find((u) => u.firebaseUID === req.user.uid);
    if (!user) return res.status(404).json({ success: false, message: 'User profile not found.' });
    Object.assign(user, updates);
    writeStore(store);
    return res.json({ success: true, data: user });
  } catch (error) {
    console.error('PUT /api/users/me error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// GET /api/users (Admin only)
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    if (isDbActive()) {
      const users = await User.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: users, total: users.length });
    }
    const { users } = readStore();
    return res.json({ success: true, data: users, total: users.length });
  } catch (error) {
    console.error('GET /api/users error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
