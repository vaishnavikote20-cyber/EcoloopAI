const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Item = require('../models/Item');
const { verifyToken } = require('../middleware/verifyToken');
const { body, validationResult } = require('express-validator');
const { readStore, writeStore, makeId } = require('../utils/localStore');

const isDbActive = () => mongoose.connection.readyState === 1;

const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, msg: e.msg })),
    });
  }
  return null;
};

// ═══════════════════════════════════════════════════════════
//  GET /api/items
// ═══════════════════════════════════════════════════════════
router.get('/', async (req, res) => {
  try {
    const {
      search,
      category,
      condition,
      listingType,
      minPrice,
      maxPrice,
      page = 1,
      limit = 24,
      sort = 'newest',
    } = req.query;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 24));
    const skip = (pageNum - 1) * limitNum;

    if (isDbActive()) {
      const filter = { status: 'available' };
      if (search) {
        filter.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { category: { $regex: search, $options: 'i' } },
        ];
      }
      if (category) filter.category = category;
      if (condition) filter.condition = condition;
      if (listingType) filter.listingType = listingType;
      if (minPrice !== undefined && minPrice !== '') {
        filter.price = { ...filter.price, $gte: Number(minPrice) };
      }
      if (maxPrice !== undefined && maxPrice !== '') {
        filter.price = { ...filter.price, $lte: Number(maxPrice) };
      }

      const sortMap = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        'price-asc': { price: 1 },
        'price-desc': { price: -1 },
      };
      const sortOption = sortMap[sort] || sortMap.newest;

      const total = await Item.countDocuments(filter);
      const items = await Item.find(filter).sort(sortOption).skip(skip).limit(limitNum).lean();

      return res.json({
        success: true,
        data: {
          items,
          pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
        },
      });
    }

    // Local persistent fallback when Atlas is unreachable
    const store = readStore();
    let list = store.items.filter((i) => i.status === 'available');
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
      );
    }
    if (category) list = list.filter((i) => i.category === category);
    if (condition) list = list.filter((i) => i.condition === condition);
    if (listingType) list = list.filter((i) => i.listingType === listingType);
    if (minPrice !== undefined && minPrice !== '') list = list.filter((i) => i.price >= Number(minPrice));
    if (maxPrice !== undefined && maxPrice !== '') list = list.filter((i) => i.price <= Number(maxPrice));

    if (sort === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sort === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sort === 'oldest') list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = list.length;
    const paged = list.slice(skip, skip + limitNum);
    return res.json({
      success: true,
      data: {
        items: paged,
        pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
      },
    });
  } catch (error) {
    console.error('GET /api/items error:', error);
    return res.status(500).json({ success: false, message: 'Server error while fetching items.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/items/my/listings
// ═══════════════════════════════════════════════════════════
router.get('/my/listings', verifyToken, async (req, res) => {
  try {
    if (isDbActive()) {
      const items = await Item.find({ sellerUID: req.user.uid }).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }
    const store = readStore();
    const items = store.items
      .filter((i) => i.sellerUID === req.user.uid)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, data: items });
  } catch (error) {
    console.error('GET /api/items/my/listings error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET /api/items/:id
// ═══════════════════════════════════════════════════════════
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (isDbActive()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Item not found.' });
      }
      const item = await Item.findById(id).lean();
      if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
      return res.json({ success: true, data: item });
    }

    const store = readStore();
    const item = store.items.find((i) => String(i._id) === String(id));
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    return res.json({ success: true, data: item });
  } catch (error) {
    console.error('GET /api/items/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  POST /api/items
// ═══════════════════════════════════════════════════════════
router.post(
  '/',
  verifyToken,
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ min: 3, max: 120 }),
    body('category').notEmpty().withMessage('Category is required'),
    body('description').trim().notEmpty().withMessage('Description is required').isLength({ min: 10, max: 1000 }),
    body('price').isNumeric().withMessage('Price must be a number').custom((v) => Number(v) >= 0),
    body('condition').isIn(['New', 'Like New', 'Good', 'Fair']).withMessage('Invalid condition'),
    body('listingType').isIn(['sell', 'donate', 'exchange']).withMessage('Invalid listing type'),
  ],
  async (req, res) => {
    const err = handleValidation(req, res);
    if (err) return;

    try {
      const newItemData = {
        title: req.body.title.trim(),
        category: req.body.category,
        description: req.body.description.trim(),
        price: req.body.listingType === 'sell' ? Number(req.body.price) : 0,
        condition: req.body.condition,
        listingType: req.body.listingType,
        imageURL: req.body.imageURL || '',
        sellerUID: req.user.uid,
        sellerName: req.user.name || req.body.sellerName || 'Student Seller',
        sellerEmail: req.user.email,
        status: 'available',
      };

      if (isDbActive()) {
        const item = await Item.create(newItemData);
        return res.status(201).json({
          success: true,
          message: 'Item listed successfully!',
          data: item,
        });
      }

      const store = readStore();
      const now = new Date().toISOString();
      const item = { _id: makeId('item'), ...newItemData, createdAt: now, updatedAt: now };
      store.items.unshift(item);
      writeStore(store);
      return res.status(201).json({
        success: true,
        message: 'Item listed successfully!',
        data: item,
      });
    } catch (error) {
      console.error('POST /api/items error:', error);
      return res.status(500).json({ success: false, message: 'Server error while creating item.' });
    }
  }
);

// ═══════════════════════════════════════════════════════════
//  PUT /api/items/:id
// ═══════════════════════════════════════════════════════════
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['title', 'category', 'description', 'price', 'condition', 'listingType', 'imageURL', 'status'];
    const allowedUpdates = {};
    for (const field of fields) {
      if (req.body[field] !== undefined) allowedUpdates[field] = req.body[field];
    }

    if (isDbActive()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Item not found.' });
      }
      const item = await Item.findById(id);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
      if (item.sellerUID !== req.user.uid && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'You can only update your own listings.' });
      }
      const updated = await Item.findByIdAndUpdate(id, { $set: allowedUpdates }, { new: true, runValidators: true });
      return res.json({ success: true, message: 'Item updated successfully!', data: updated });
    }

    const store = readStore();
    const idx = store.items.findIndex((i) => String(i._id) === String(id));
    if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (store.items[idx].sellerUID !== req.user.uid && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only update your own listings.' });
    }
    store.items[idx] = { ...store.items[idx], ...allowedUpdates, updatedAt: new Date().toISOString() };
    writeStore(store);
    return res.json({ success: true, message: 'Item updated successfully!', data: store.items[idx] });
  } catch (error) {
    console.error('PUT /api/items/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error while updating item.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  DELETE /api/items/:id
// ═══════════════════════════════════════════════════════════
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    if (isDbActive()) {
      if (!mongoose.isValidObjectId(id)) {
        return res.status(404).json({ success: false, message: 'Item not found.' });
      }
      const item = await Item.findById(id);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
      if (item.sellerUID !== req.user.uid && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'You can only delete your own listings.' });
      }
      await Item.findByIdAndDelete(id);
      return res.json({ success: true, message: 'Item deleted successfully.' });
    }

    const store = readStore();
    const idx = store.items.findIndex((i) => String(i._id) === String(id));
    if (idx === -1) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (store.items[idx].sellerUID !== req.user.uid && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'You can only delete your own listings.' });
    }
    store.items.splice(idx, 1);
    writeStore(store);
    return res.json({ success: true, message: 'Item deleted successfully.' });
  } catch (error) {
    console.error('DELETE /api/items/:id error:', error);
    return res.status(500).json({ success: false, message: 'Server error while deleting item.' });
  }
});

module.exports = router;
