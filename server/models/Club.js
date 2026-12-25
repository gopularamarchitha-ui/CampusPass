/**
 * Module Owner: Gongupally Spandana (Clubs & Events)
 */
const mongoose = require('mongoose');

const clubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Club name is required.'],
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, 'Club description is required.'],
      trim: true,
      minlength: 10,
      maxlength: 1000,
    },
    category: {
      type: String,
      required: [true, 'Club category is required.'],
      trim: true,
      maxlength: 60,
    },
    organiser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Club organiser reference is required.'],
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Club', clubSchema);
