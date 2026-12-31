const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Item = require('../models/Item');
const { verifyToken } = require('../middleware/verifyToken');
const { readStore, writeStore, makeId } = require('../utils/localStore');

const isDbActive = () => mongoose.connection.readyState === 1;

// ═══════════════════════════════════════════════════════════
//  POST /api/orders
// ═══════════════════════════════════════════════════════════
router.post('/', verifyToken, async (req, res) => {
  try {
    const { itemId, note = '', meetupLocation = 'Campus Student Center' } = req.body;
    if (!itemId || typeof itemId !== 'string' || !itemId.trim()) {
      return res.status(400).json({ success: false, message: 'Valid itemId is required.' });
    }
    const cleanItemId = itemId.trim();

    if (isDbActive()) {
      if (!mongoose.isValidObjectId(cleanItemId)) {
        return res.status(404).json({
          success: false,
          message: 'This item is not an active database listing and cannot be requested.',
        });
      }

      const item = await Item.findById(cleanItemId);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
      if (item.status !== 'available') {
        return res.status(400).json({
          success: false,
          message: `This item is no longer available (current status: ${item.status}).`,
        });
      }
      if (item.sellerUID === req.user.uid) {
        return res.status(400).json({ success: false, message: 'You cannot request your own listing.' });
      }

      const existingActive = await Order.findOne({
        itemId: item._id,
        buyerUID: req.user.uid,
        status: { $in: ['requested', 'accepted'] },
      });
      if (existingActive) {
        return res.status(409).json({
          success: false,
          message: 'You already have an active request for this item. Check your Dashboard for updates.',
        });
      }

      const order = await Order.create({
        itemId: item._id,
        itemTitle: item.title,
        itemImage: item.imageURL || '',
        listingType: item.listingType,
        price: item.price,
        buyerUID: req.user.uid,
        buyerName: req.user.name || 'Student Buyer',
        buyerEmail: req.user.email,
        sellerUID: item.sellerUID,
        sellerName: item.sellerName,
        sellerEmail: item.sellerEmail,
        status: 'requested',
        meetupLocation: String(meetupLocation || '').trim() || 'Campus Student Center',
        note: String(note || '').trim(),
      });

      return res.status(201).json({ success: true, message: 'Request sent to the seller!', data: order });
    }

    // Local persistent fallback
    const store = readStore();
    const item = store.items.find((i) => String(i._id) === cleanItemId);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (item.status !== 'available') {
      return res.status(400).json({
        success: false,
        message: `This item is no longer available (current status: ${item.status}).`,
      });
    }
    if (item.sellerUID === req.user.uid) {
      return res.status(400).json({ success: false, message: 'You cannot request your own listing.' });
    }

    const existingActiveLocal = store.orders.find(
      (o) =>
        String(o.itemId) === String(item._id) &&
        o.buyerUID === req.user.uid &&
        (o.status === 'requested' || o.status === 'accepted')
    );
    if (existingActiveLocal) {
      return res.status(409).json({
        success: false,
        message: 'You already have an active request for this item. Check your Dashboard for updates.',
      });
    }

    const now = new Date().toISOString();
    const order = {
      _id: makeId('ord'),
      itemId: item._id,
      itemTitle: item.title,
      itemImage: item.imageURL || '',
      listingType: item.listingType,
      price: item.price,
      buyerUID: req.user.uid,
      buyerName: req.user.name || 'Student Buyer',
      buyerEmail: req.user.email,
      sellerUID: item.sellerUID,
      sellerName: item.sellerName,
      sellerEmail: item.sellerEmail,
      status: 'requested',
      meetupLocation: String(meetupLocation || '').trim() || 'Campus Student Center',
      note: String(note || '').trim(),
      createdAt: now,
      updatedAt: now,
    };
    store.orders.unshift(order);
    writeStore(store);

    return res.status(201).json({ success: true, message: 'Request sent to the seller!', data: order });
  } catch (error) {
    console.error('POST /api/orders error:', error);
    return res.status(500).json({ success: false, message: 'Server error while creating order.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/orders/my-purchases
// ═══════════════════════════════════════════════════════════
router.get('/my-purchases', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      const orders = await Order.find({ buyerUID: req.user.uid }).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: orders });
    }
    const store = readStore();
    const orders = store.orders
      .filter((o) => o.buyerUID === req.user.uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, data: orders });
  } catch (error) {
    console.error('GET /api/orders/my-purchases error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/orders/seller-requests
// ═══════════════════════════════════════════════════════════
router.get('/seller-requests', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      const orders = await Order.find({ sellerUID: req.user.uid }).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: orders });
    }
    const store = readStore();
    const orders = store.orders
      .filter((o) => o.sellerUID === req.user.uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, data: orders });
  } catch (error) {
    console.error('GET /api/orders/seller-requests error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  PUT /api/orders/:id/status
// ═══════════════════════════════════════════════════════════
router.put('/:id/status', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['requested', 'accepted', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid order status.' });
    }

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      const order = await Order.findById(id);
      if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
      const isSeller = order.sellerUID === req.user.uid;
      const isBuyer = order.buyerUID === req.user.uid;
      const isAdmin = req.user.role === 'admin';
      if (!isSeller && !isBuyer && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Not authorized to update this order.' });
      }
      if (status === 'accepted' && !isSeller && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Only the seller can accept a request.' });
      }
      order.status = status;
      await order.save();
      if (status === 'completed') {
        const item = await Item.findById(order.itemId);
        if (item && item.status === 'available') {
          item.status = item.listingType === 'donate' ? 'donated' : item.listingType === 'exchange' ? 'exchanged' : 'sold';
          await item.save();
        }
      }
      return res.json({ success: true, message: `Order marked as ${status}.`, data: order });
    }

    const store = readStore();
    const order = store.orders.find((o) => String(o._id) === String(id));
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
    const isSeller = order.sellerUID === req.user.uid;
    const isBuyer = order.buyerUID === req.user.uid;
    const isAdmin = req.user.role === 'admin';
    if (!isSeller && !isBuyer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this order.' });
    }
    if (status === 'accepted' && !isSeller && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Only the seller can accept a request.' });
    }
    order.status = status;
    order.updatedAt = new Date().toISOString();
    if (status === 'completed') {
      const item = store.items.find((i) => String(i._id) === String(order.itemId));
      if (item && item.status === 'available') {
        item.status = item.listingType === 'donate' ? 'donated' : item.listingType === 'exchange' ? 'exchanged' : 'sold';
      }
    }
    writeStore(store);
    return res.json({ success: true, message: `Order marked as ${status}.`, data: order });
  } catch (error) {
    console.error('PUT /api/orders/:id/status error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

module.exports = router;
