/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 * MongoDB Mongoose repository for ticket types.
 */
const mongoose = require('mongoose');
const TicketType = require('../../../models/TicketType');
const Registration = require('../../../models/Registration');
const AppError = require('../../../utils/AppError');

function assertValidId(id, label = 'ticket type') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function mapTicketType(doc, soldCount = null) {
  if (!doc) return null;
  const ev = doc.event && typeof doc.event === 'object' && doc.event._id ? doc.event : null;
  const sold = soldCount !== null ? Number(soldCount) : Number(doc.soldCount || 0);
  const quantity = Number(doc.quantity);
  return {
    id: String(doc._id),
    eventId: ev ? String(ev._id) : String(doc.event),
    eventTitle: ev ? ev.title : null,
    name: doc.name,
    description: doc.description || '',
    price: Number(doc.price),
    quantity,
    soldCount: sold,
    availableSeats: Math.max(0, quantity - sold),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

const ticketTypeRepo = {
  async create({ eventId, name, description = '', price = 0, quantity }) {
    assertValidId(eventId, 'event');
    const doc = await TicketType.create({
      event: eventId,
      name,
      description,
      price,
      quantity,
      soldCount: 0,
    });
    return this.findById(doc._id);
  },

  async findAll({ eventId = null } = {}) {
    const query = {};
    if (eventId) {
      assertValidId(eventId, 'event');
      query.event = eventId;
    }
    const docs = await TicketType.find(query)
      .populate('event', 'title')
      .sort({ price: 1, _id: 1 })
      .lean();

    const ttIds = docs.map((d) => d._id);
    const soldAgg = await Registration.aggregate([
      { $match: { ticketType: { $in: ttIds }, status: 'confirmed' } },
      { $group: { _id: '$ticketType', sold: { $sum: 1 } } },
    ]);
    const soldMap = new Map(soldAgg.map((r) => [String(r._id), r.sold]));

    return docs.map((d) => mapTicketType(d, soldMap.get(String(d._id)) || 0));
  },

  async findById(id) {
    assertValidId(id, 'ticket type');
    const doc = await TicketType.findById(id).populate('event', 'title').lean();
    if (!doc) return null;
    const sold = await Registration.countDocuments({ ticketType: doc._id, status: 'confirmed' });
    return mapTicketType(doc, sold);
  },

  async update(id, { name, description, price, quantity }) {
    assertValidId(id, 'ticket type');
    const update = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (price !== undefined) update.price = price;
    if (quantity !== undefined) update.quantity = quantity;

    const doc = await TicketType.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!doc) return null;
    return this.findById(doc._id);
  },

  async remove(id) {
    assertValidId(id, 'ticket type');
    const doc = await TicketType.findByIdAndDelete(id);
    return Boolean(doc);
  },
};

module.exports = ticketTypeRepo;
