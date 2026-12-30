const mongoose = require('mongoose');

/**
 * Order Model
 *
 * Tracks student purchase, donation, or exchange requests and completed handoffs
 * on Ecoloop AI. Does not store any sensitive payment credentials.
 */
const orderSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item ID is required'],
    },
    itemTitle: {
      type: String,
      required: true,
      trim: true,
    },
    itemImage: {
      type: String,
      default: '',
    },
    listingType: {
      type: String,
      enum: ['sell', 'donate', 'exchange'],
      default: 'sell',
    },
    price: {
      type: Number,
      default: 0,
      min: 0,
    },
    buyerUID: {
      type: String,
      required: [true, 'Buyer UID is required'],
    },
    buyerName: {
      type: String,
      required: true,
      trim: true,
    },
    buyerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    sellerUID: {
      type: String,
      required: [true, 'Seller UID is required'],
    },
    sellerName: {
      type: String,
      required: true,
      trim: true,
    },
    sellerEmail: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    status: {
      type: String,
      enum: ['requested', 'accepted', 'completed', 'cancelled'],
      default: 'requested',
    },
    meetupLocation: {
      type: String,
      trim: true,
      default: 'Campus Student Center',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ buyerUID: 1, createdAt: -1 });
orderSchema.index({ sellerUID: 1, createdAt: -1 });
orderSchema.index({ itemId: 1 });
orderSchema.index({ status: 1 });

module.exports = mongoose.model('Order', orderSchema);
