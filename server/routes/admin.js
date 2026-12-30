const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Item = require('../models/Item');
const Order = require('../models/Order');
const Report = require('../models/Report');
const { verifyToken, requireAdmin } = require('../middleware/verifyToken');
const { readStore, writeStore } = require('../utils/localStore');

const isDbActive = () => mongoose.connection.readyState === 1;

router.use(verifyToken, requireAdmin);

router.get('/analytics', async (req, res) => {
  try {
    if (isDbActive()) {
      const [
        totalStudents, activeStudents, suspendedStudents,
        totalListings, activeListings, soldListings, donatedListings, exchangedListings,
        totalOrders, completedPurchases, pendingOrders, totalReports, pendingReports,
      ] = await Promise.all([
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'student', status: { $ne: 'suspended' } }),
        User.countDocuments({ role: 'student', status: 'suspended' }),
        Item.countDocuments(),
        Item.countDocuments({ status: 'available' }),
        Item.countDocuments({ status: 'sold' }),
        Item.countDocuments({ status: 'donated' }),
        Item.countDocuments({ status: 'exchanged' }),
        Order.countDocuments(),
        Order.countDocuments({ status: 'completed' }),
        Order.countDocuments({ status: { $in: ['requested', 'accepted'] } }),
        Report.countDocuments(),
        Report.countDocuments({ status: 'pending' }),
      ]);
      return res.json({
        success: true,
        data: {
          totalStudents, activeStudents, suspendedStudents,
          totalListings, activeListings, soldListings, donatedListings, exchangedListings,
          totalOrders, completedPurchases, pendingOrders, totalReports, pendingReports,
        },
      });
    }

    const { users, items, orders, reports } = readStore();
    const students = users.filter((u) => u.role === 'student');
    return res.json({
      success: true,
      data: {
        totalStudents: students.length,
        activeStudents: students.filter((u) => u.status !== 'suspended').length,
        suspendedStudents: students.filter((u) => u.status === 'suspended').length,
        totalListings: items.length,
        activeListings: items.filter((i) => i.status === 'available').length,
        soldListings: items.filter((i) => i.status === 'sold').length,
        donatedListings: items.filter((i) => i.status === 'donated').length,
        exchangedListings: items.filter((i) => i.status === 'exchanged').length,
        totalOrders: orders.length,
        completedPurchases: orders.filter((o) => o.status === 'completed').length,
        pendingOrders: orders.filter((o) => ['requested', 'accepted'].includes(o.status)).length,
        totalReports: reports.length,
        pendingReports: reports.filter((r) => r.status === 'pending').length,
      },
    });
  } catch (error) {
    console.error('GET /api/admin/analytics error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.get('/users', async (req, res) => {
  try {
    if (isDbActive()) {
      const users = await User.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: users });
    }
    const { users } = readStore();
    return res.json({ success: true, data: users });
  } catch (error) {
    console.error('GET /api/admin/users error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.put('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be active or suspended.' });
    }

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      const target = await User.findById(id);
      if (!target) return res.status(404).json({ success: false, message: 'User not found.' });
      if (target.firebaseUID === req.user.uid) {
        return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
      }
      target.status = status;
      await target.save();
      return res.json({ success: true, message: `User status updated to ${status}.`, data: target });
    }

    const store = readStore();
    const target = store.users.find((u) => String(u._id) === String(id));
    if (!target) return res.status(404).json({ success: false, message: 'User not found.' });
    if (target.firebaseUID === req.user.uid) {
      return res.status(400).json({ success: false, message: 'You cannot suspend your own account.' });
    }
    target.status = status;
    writeStore(store);
    return res.json({ success: true, message: `User status updated to ${status}.`, data: target });
  } catch (error) {
    console.error('PUT /api/admin/users/:id/status error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.get('/items', async (req, res) => {
  try {
    if (isDbActive()) {
      const items = await Item.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }
    const { items } = readStore();
    return res.json({ success: true, data: items });
  } catch (error) {
    console.error('GET /api/admin/items error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

router.get('/orders', async (req, res) => {
  try {
    if (isDbActive()) {
      const orders = await Order.find().sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: orders });
    }
    const { orders } = readStore();
    return res.json({ success: true, data: orders });
  } catch (error) {
    console.error('GET /api/admin/orders error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
