// Module 1: Database & Configuration
const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Email is not valid'], // an empty value is allowed
    },
    address: { type: String, trim: true },
    company: { type: String, trim: true },
    notes: { type: String, trim: true },
    status: {
      type: String,
      enum: ['lead', 'active', 'inactive'],
      default: 'lead',
    },
    // Reference to the user who added this customer.
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Text index used by the customer search. Language "none" keeps every word
// exactly as written, which suits names better than English word rules.
customerSchema.index(
  { name: 'text', email: 'text', company: 'text' },
  { default_language: 'none' }
);

module.exports = mongoose.model('Customer', customerSchema);
