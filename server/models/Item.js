const mongoose = require('mongoose');

/**
 * Item Model
 * 
 * Represents a single listing on Campus Reuse Hub.
 * sellerUID links back to the Firebase Auth user (not the MongoDB User _id).
 * This is intentional — Firebase UID is the universal identifier across
 * both the client (Firebase SDK) and the server (Firebase Admin SDK).
 */
const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Item title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [120, 'Title must be under 120 characters'],
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'Books',
        'Electronics',
        'Lab Equipment',
        'Stationery',
        'Clothing',
        'Instruments',
        'Sports',
        'Other',
      ],
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description must be under 1000 characters'],
    },

    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      default: 0,
    },

    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: ['New', 'Like New', 'Good', 'Fair'],
    },

    listingType: {
      type: String,
      required: [true, 'Listing type is required'],
      enum: ['sell', 'donate', 'exchange'],
    },

    // URL of the uploaded image (stored in Firebase Storage in Phase 6)
    imageURL: {
      type: String,
      default: '',
    },

    // Firebase UID of the student who created the listing
    sellerUID: {
      type: String,
      required: [true, 'Seller UID is required'],
    },

    // Seller's display name — stored here to avoid extra DB lookup on browse
    sellerName: {
      type: String,
      required: [true, 'Seller name is required'],
      trim: true,
    },

    // Seller's email — used for "Contact Seller" mailto link
    sellerEmail: {
      type: String,
      required: [true, 'Seller email is required'],
      trim: true,
      lowercase: true,
    },

    status: {
      type: String,
      enum: ['available', 'sold', 'donated', 'exchanged', 'removed'],
      default: 'available',
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt automatically
  }
);

// Index for fast search queries on title and category
itemSchema.index({ title: 'text', description: 'text' });
itemSchema.index({ category: 1 });
itemSchema.index({ sellerUID: 1 });
itemSchema.index({ status: 1 });

module.exports = mongoose.model('Item', itemSchema);
