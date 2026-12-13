const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const Report  = require('../models/Report');
const Item    = require('../models/Item');
const { verifyToken } = require('../middleware/verifyToken');

let fallbackReports = [
  {
    _id: 'rep_001',
    itemId: {
      _id: '66d01a222222222222222222',
      title: 'Scientific Calculator Casio FX-991ES',
      sellerName: 'Priya Sharma',
      status: 'available',
    },
    reportedBy: 'dev-user-001',
    reason: 'Misleading information',
    details: 'Price might be slightly high for this model.',
    status: 'pending',
    createdAt: new Date().toISOString(),
  }
];

const isDbActive = () => mongoose.connection.readyState === 1;

// ═══════════════════════════════════════════════════════════
//  POST /api/reports
// ═══════════════════════════════════════════════════════════
router.post('/', verifyToken, async (req, res) => {
  try {
    const { itemId, reason, details } = req.body;

    if (isDbActive() && mongoose.isValidObjectId(itemId)) {
      const report = await Report.create({
        itemId,
        reportedBy: req.user.uid,
        reason,
        details: details || '',
      });
      return res.status(201).json({ success: true, message: 'Report submitted for review.', data: report });
    }

    const report = {
      _id: 'rep_' + Date.now(),
      itemId: { _id: itemId, title: 'Reported Item', sellerName: 'Student Seller', status: 'available' },
      reportedBy: req.user.uid,
      reason,
      details: details || '',
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    fallbackReports.unshift(report);

    res.status(201).json({ success: true, message: 'Report submitted for review.', data: report });
  } catch (error) {
    console.error('POST /api/reports error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET  /api/reports (Admin)
// ═══════════════════════════════════════════════════════════
router.get('/', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      const reports = await Report.find().populate('itemId', 'title sellerName status').sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: reports, total: reports.length });
    }
    res.json({ success: true, data: fallbackReports, total: fallbackReports.length });
  } catch (error) {
    console.error('GET /api/reports error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  PUT  /api/reports/:id (Admin resolve)
// ═══════════════════════════════════════════════════════════
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      const report = await Report.findByIdAndUpdate(id, { status }, { new: true });
      return res.json({ success: true, message: `Report marked as ${status}.`, data: report });
    }

    const report = fallbackReports.find(r => String(r._id) === String(id));
    if (report) report.status = status;

    res.json({ success: true, message: `Report marked as ${status}.`, data: report });
  } catch (error) {
    console.error('PUT /api/reports/:id error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
