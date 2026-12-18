/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 */
const mongoose = require('mongoose');

const ticketTypeSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Ticket type name is required.'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'Ticket price cannot be negative.'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required.'],
      min: [1, 'Quantity must be at least 1.'],
    },
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

ticketTypeSchema.index({ event: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('TicketType', ticketTypeSchema);
