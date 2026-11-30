const mongoose = require('mongoose');
const { TYPES, CATEGORIES, STATUSES } = require('../constants');

const itemSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
    type: { type: String, required: true, enum: TYPES, immutable: true },
    category: { type: String, required: true, enum: CATEGORIES },
    location: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    eventDate: { type: Date, required: true },
    status: { type: String, enum: STATUSES, default: 'actif' },
    returnedAt: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

module.exports = mongoose.model('Item', itemSchema);
