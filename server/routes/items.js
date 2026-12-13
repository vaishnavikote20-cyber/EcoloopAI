const express = require('express');
const router  = express.Router();
const mongoose = require('mongoose');
const Item    = require('../models/Item');
const { verifyToken } = require('../middleware/verifyToken');
const { body, query, param, validationResult } = require('express-validator');

// Initial seed items for resilient demo mode
let fallbackItems = [
  {
    _id: '66d01a111111111111111111',
    title: 'Engineering Mathematics Vol. 1 & 2',
    category: 'Books',
    description: 'B.E. first year maths textbooks in excellent condition. Solved examples and practice problems included.',
    price: 250,
    condition: 'Like New',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600&q=80',
    sellerUID: 'dev-user-001',
    sellerName: 'Rohan Mehta',
    sellerEmail: 'rohan@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    _id: '66d01a222222222222222222',
    title: 'Scientific Calculator Casio FX-991ES',
    category: 'Electronics',
    description: 'Full working condition. Ideal for engineering, maths and physics. Original box not available.',
    price: 400,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1611532736597-de2d4265fba3?w=600&q=80',
    sellerUID: 'dev-user-002',
    sellerName: 'Priya Sharma',
    sellerEmail: 'priya@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    _id: '66d01a333333333333333333',
    title: 'Chemistry Lab Coat (Size M)',
    category: 'Lab Equipment',
    description: 'White lab coat, used for one semester. Washed and in good condition. Size Medium.',
    price: 0,
    condition: 'Good',
    listingType: 'donate',
    imageURL: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=600&q=80',
    sellerUID: 'dev-user-003',
    sellerName: 'Ananya Rao',
    sellerEmail: 'ananya@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  {
    _id: '66d01a444444444444444444',
    title: 'Dell Laptop Core i5 8th Gen',
    category: 'Electronics',
    description: '8GB RAM, 256GB SSD. Good for programming and everyday college use. Minor scratches on lid.',
    price: 18000,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80',
    sellerUID: 'dev-user-004',
    sellerName: 'Karthik Varma',
    sellerEmail: 'karthik@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
  {
    _id: '66d01a555555555555555555',
    title: 'Drawing Instruments Set',
    category: 'Stationery',
    description: 'Complete set including compass, divider, set squares and protractor. Used for one year.',
    price: 150,
    condition: 'Good',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1600267165477-6d4cc741b379?w=600&q=80',
    sellerUID: 'dev-user-005',
    sellerName: 'Meera Joshi',
    sellerEmail: 'meera@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
  {
    _id: '66d01a666666666666666666',
    title: 'Data Structures & Algorithms (CLRS)',
    category: 'Books',
    description: 'Cormen CLRS 3rd edition. Some pencil markings but otherwise in great condition.',
    price: 0,
    condition: 'Fair',
    listingType: 'exchange',
    imageURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&q=80',
    sellerUID: 'dev-user-006',
    sellerName: 'Suresh Kumar',
    sellerEmail: 'suresh@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
  {
    _id: '66d01a777777777777777777',
    title: 'USB-C Laptop Charger 65W',
    category: 'Electronics',
    description: 'Compatible with Dell, HP, Lenovo. Slightly frayed cable at one end, but works perfectly.',
    price: 300,
    condition: 'Fair',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600&q=80',
    sellerUID: 'dev-user-007',
    sellerName: 'Divya Patel',
    sellerEmail: 'divya@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 0.5 * 86400000).toISOString(),
  },
  {
    _id: '66d01a888888888888888888',
    title: 'Physics Practical Manual',
    category: 'Books',
    description: 'First year physics practical manual. All experiments completed and signed. Very clean.',
    price: 80,
    condition: 'Like New',
    listingType: 'sell',
    imageURL: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=600&q=80',
    sellerUID: 'dev-user-008',
    sellerName: 'Aditya Lokhande',
    sellerEmail: 'aditya@college.edu',
    status: 'available',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
];

const isDbActive = () => mongoose.connection.readyState === 1;

// ── Helper: send validation errors as a clean response ──────────────────────
const handleValidation = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, msg: e.msg })),
    });
  }
  return null;
};

// ═══════════════════════════════════════════════════════════
//  GET  /api/items
//  Public — browse all available items with optional filters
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
      page  = 1,
      limit = 24,
      sort  = 'newest',
    } = req.query;

    if (isDbActive()) {
      const filter = { status: 'available' };
      if (search)      filter.$text = { $search: search };
      if (category)    filter.category    = category;
      if (condition)   filter.condition   = condition;
      if (listingType) filter.listingType = listingType;
      if (minPrice || maxPrice) {
        filter.price = {};
        if (minPrice) filter.price.$gte = Number(minPrice);
        if (maxPrice) filter.price.$lte = Number(maxPrice);
      }

      const sortMap = {
        newest:       { createdAt: -1 },
        oldest:       { createdAt:  1 },
        'price-asc':  { price:  1 },
        'price-desc': { price: -1 },
      };
      const sortOption = sortMap[sort] || sortMap.newest;

      const skip  = (Number(page) - 1) * Number(limit);
      const total = await Item.countDocuments(filter);
      const items = await Item.find(filter).sort(sortOption).skip(skip).limit(Number(limit)).lean();

      return res.json({
        success: true,
        data: {
          items,
          pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit)),
          },
        },
      });
    }

    // ── Resilient In-Memory Mode ──────────────────────────────
    let result = fallbackItems.filter(item => item.status === 'available');

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(item =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    if (category)    result = result.filter(item => item.category.toLowerCase() === category.toLowerCase());
    if (condition)   result = result.filter(item => item.condition === condition);
    if (listingType) result = result.filter(item => item.listingType === listingType);
    if (minPrice)    result = result.filter(item => item.price >= Number(minPrice));
    if (maxPrice)    result = result.filter(item => item.price <= Number(maxPrice));

    if (sort === 'price-asc')  result.sort((a,b) => a.price - b.price);
    else if (sort === 'price-desc') result.sort((a,b) => b.price - a.price);
    else if (sort === 'oldest') result.sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
    else result.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = result.length;
    const skip  = (Number(page) - 1) * Number(limit);
    const paginatedItems = result.slice(skip, skip + Number(limit));

    res.json({
      success: true,
      data: {
        items: paginatedItems,
        pagination: {
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error('GET /api/items error:', error);
    res.status(500).json({ success: false, message: 'Server error while fetching items.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET  /api/items/my/listings
//  Protected — get all listings by the logged-in user
// ═══════════════════════════════════════════════════════════
router.get('/my/listings', verifyToken, async (req, res) => {
  try {
    const userUID = req.user.uid;

    if (isDbActive()) {
      const items = await Item.find({ sellerUID: userUID }).sort({ createdAt: -1 }).lean();
      return res.json({ success: true, data: items });
    }

    // In-memory mode: match user UID or email
    const items = fallbackItems.filter(i =>
      i.sellerUID === userUID || i.sellerEmail === req.user.email
    );
    res.json({ success: true, data: items });
  } catch (error) {
    console.error('GET /api/items/my/listings error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  GET  /api/items/:id
//  Public — get a single item by its ID
// ═══════════════════════════════════════════════════════════
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      const item = await Item.findById(id).lean();
      if (item) return res.json({ success: true, data: item });
    }

    const item = fallbackItems.find(i => String(i._id) === String(id));
    if (!item) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }
    res.json({ success: true, data: item });
  } catch (error) {
    console.error('GET /api/items/:id error:', error);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  POST /api/items
//  Protected — create a new listing (requires login)
// ═══════════════════════════════════════════════════════════
router.post('/',
  verifyToken,
  [
    body('title')       .trim().notEmpty().withMessage('Title is required').isLength({ max: 120 }),
    body('category')    .notEmpty().withMessage('Category is required'),
    body('description') .trim().notEmpty().withMessage('Description is required').isLength({ min: 10, max: 1000 }),
    body('price')       .isNumeric().withMessage('Price must be a number').custom(v => v >= 0),
    body('condition')   .notEmpty().withMessage('Invalid condition'),
    body('listingType') .isIn(['sell','donate','exchange']).withMessage('Invalid listing type'),
  ],
  async (req, res) => {
    const err = handleValidation(req, res); if (err) return;
    try {
      const newItemData = {
        ...req.body,
        sellerUID:   req.user.uid,
        sellerName:  req.body.sellerName || req.user.name || 'Student Seller',
        sellerEmail: req.body.sellerEmail || req.user.email || 'student@college.edu',
        status:      'available',
        createdAt:   new Date().toISOString(),
      };

      if (isDbActive()) {
        const item = await Item.create(newItemData);
        return res.status(201).json({
          success: true,
          message: 'Item listed successfully!',
          data: item,
        });
      }

      // In-memory mode: assign unique id and prepend to list
      const newItem = {
        _id: 'item_' + Date.now() + Math.random().toString(36).substring(2, 7),
        ...newItemData,
      };
      fallbackItems.unshift(newItem);

      res.status(201).json({
        success: true,
        message: 'Item listed successfully!',
        data: newItem,
      });
    } catch (error) {
      console.error('POST /api/items error:', error);
      res.status(500).json({ success: false, message: 'Server error while creating item.' });
    }
  }
);

// ═══════════════════════════════════════════════════════════
//  PUT  /api/items/:id
//  Protected — edit or update listing status (sold/donated/etc)
// ═══════════════════════════════════════════════════════════
router.put('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      const item = await Item.findById(id);
      if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });

      const updated = await Item.findByIdAndUpdate(
        id,
        { $set: req.body },
        { new: true, runValidators: true }
      );
      return res.json({ success: true, message: 'Item updated successfully!', data: updated });
    }

    const index = fallbackItems.findIndex(i => String(i._id) === String(id));
    if (index === -1) {
      return res.status(404).json({ success: false, message: 'Item not found.' });
    }

    fallbackItems[index] = { ...fallbackItems[index], ...req.body };
    res.json({ success: true, message: 'Item updated successfully!', data: fallbackItems[index] });
  } catch (error) {
    console.error('PUT /api/items/:id error:', error);
    res.status(500).json({ success: false, message: 'Server error while updating item.' });
  }
});

// ═══════════════════════════════════════════════════════════
//  DELETE /api/items/:id
//  Protected — delete a listing
// ═══════════════════════════════════════════════════════════
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (isDbActive() && mongoose.isValidObjectId(id)) {
      await Item.findByIdAndDelete(id);
      return res.json({ success: true, message: 'Item deleted successfully.' });
    }

    const beforeLen = fallbackItems.length;
    fallbackItems = fallbackItems.filter(i => String(i._id) !== String(id));
    res.json({ success: true, message: 'Item deleted successfully.' });
  } catch (error) {
    console.error('DELETE /api/items/:id error:', error);
    res.status(500).json({ success: false, message: 'Server error while deleting item.' });
  }
});

module.exports = router;
