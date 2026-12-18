/**
 * Module Owner: Gongupally Spandana (Clubs & Events)
 */
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    club: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Club',
      required: [true, 'Club reference is required.'],
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required.'],
    },
    title: {
      type: String,
      required: [true, 'Event title is required.'],
      trim: true,
      minlength: 3,
      maxlength: 140,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Event description is required.'],
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      maxlength: 60,
      index: true,
    },
    venue: {
      type: String,
      required: [true, 'Venue is required.'],
      trim: true,
      maxlength: 140,
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required.'],
      index: true,
    },
    registrationDeadline: {
      type: Date,
      required: [true, 'Registration deadline is required.'],
      validate: {
        validator: function (val) {
          return !this.eventDate || val <= this.eventDate;
        },
        message: 'Registration deadline cannot be after eventDate.',
      },
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'cancelled'],
      default: 'draft',
      index: true,
    },
    posterPath: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);
