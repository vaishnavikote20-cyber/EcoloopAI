const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Report = require('../models/Report');
const { verifyToken, requireAdmin } = require('../middleware/verifyToken');

const isDbActive = () => mongoose.connection.readyState === 1;

// ═══════════════════════════════════════════════════════════
//  POST /api/reports
//  Protected — submit a report against a listing
// ═══════════════════════════════════════════════════════════
router.post('/', verifyToken, async (req, res) => {
  try {
    if (!isDbActive()) {
      return res.status(503).json({ success: false, message: 'Database connection unavailable.' });
    }

    const { itemId, reason, details } = req.body;
    if (!itemId || !mongoose.isValidObjectId(itemId)) {
      return res.status(400).json({ success: false, message: 'Valid itemId is required.' });
    }

    const report = await Report.create({
      itemId,
      reportedBy: req.user.uid,
      reason,
      details: details || '',
    });

    return res.status(201).json({ success: true, message: 'Report submitted for review.', data: report });
  } catch (error) {
    console.error('POST /api/reports error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/reports (Admin only)
// ═══════════════════════════════════════════════════════════
router.get('/', verifyToken, requireAdmin, async (req, res) => {
  try {
    if (!isDbActive()) {
      return res.status(503).json({ success: false, message: 'Database connection unavailable.' });
    }

    const filter = req.query.status ? { status: req.query.status } : {};
    const reports = await Report.find(filter)
      .populate('itemId', 'title sellerName sellerEmail status category price')
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ success: true, data: reports, total: reports.length });
  } catch (error) {
    console.error('GET /api/reports error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  PUT /api/reports/:id (Admin only)
// ═══════════════════════════════════════════════════════════
router.put('/:id', verifyToken, requireAdmin, async (req, res) => {
  try {
    if (!isDbActive()) {
      return res.status(503).json({ success: false, message: 'Database connection unavailable.' });
    }

    const { id } = req.params;
    const { status } = req.body;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }
    if (!['pending', 'resolved', 'dismissed'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid report status.' });
    }

    const report = await Report.findByIdAndUpdate(id, { status }, { new: true });
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found.' });
    }

    return res.json({ success: true, message: `Report marked as ${status}.`, data: report });
  } catch (error) {
    console.error('PUT /api/reports/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
