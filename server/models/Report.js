const mongoose = require('mongoose');

/**
 * Report Model
 * 
 * When a student reports an inappropriate listing,
 * a document is created here.
 * Admins review reports in the Admin Dashboard.
 */
const reportSchema = new mongoose.Schema(
  {
    // The item being reported — reference to Item collection
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: [true, 'Item ID is required'],
    },

    // Firebase UID of the student who submitted the report
    reportedBy: {
      type: String,
      required: [true, 'Reporter UID is required'],
    },

    reason: {
      type: String,
      required: [true, 'Reason is required'],
      enum: [
        'Inappropriate content',
        'Wrong category',
        'Spam or duplicate',
        'Misleading information',
        'Prohibited item',
        'Other',
      ],
    },

    // Optional extra details from the reporter
    details: {
      type: String,
      trim: true,
      maxlength: [500, 'Details must be under 500 characters'],
      default: '',
    },

    status: {
      type: String,
      enum: ['pending', 'resolved', 'dismissed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

// Index so admins can quickly find all pending reports
reportSchema.index({ status: 1 });
reportSchema.index({ itemId: 1 });

module.exports = mongoose.model('Report', reportSchema);
