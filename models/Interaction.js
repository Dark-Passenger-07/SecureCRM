// Module 1: Database & Configuration
const mongoose = require('mongoose');

const interactionSchema = new mongoose.Schema(
  {
    // One customer has many interactions, so each interaction stores the customer's id.
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
      index: true, // interactions are always looked up by customer
    },
    type: {
      type: String,
      enum: ['call', 'email', 'meeting', 'follow-up', 'purchase'],
      required: true,
    },
    description: { type: String, required: true, trim: true },
    amount: { type: Number, min: 0 }, // used for purchases
    followUpDate: { type: Date }, // used for follow-ups
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Interaction', interactionSchema);
