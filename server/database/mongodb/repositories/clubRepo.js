/**
 * Module Owner: Gongupally Spandana (Clubs & Events)
 * MongoDB Mongoose repository for clubs using populate().
 */
const mongoose = require('mongoose');
const Club = require('../../../models/Club');
const Event = require('../../../models/Event');
const AppError = require('../../../utils/AppError');

function assertValidId(id, label = 'club') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function mapClub(doc, eventCount = 0) {
  if (!doc) return null;
  const org = doc.organiser && typeof doc.organiser === 'object' && doc.organiser._id ? doc.organiser : null;
  return {
    id: String(doc._id),
    name: doc.name,
    description: doc.description,
    category: doc.category,
    organiserId: org ? String(org._id) : String(doc.organiser),
    organiserName: org ? org.name : null,
    organiserEmail: org ? org.email : null,
    eventCount,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

const clubRepo = {
  async create({ name, description, category, organiserId }) {
    assertValidId(organiserId, 'organiser');
    const doc = await Club.create({ name, description, category, organiser: organiserId });
    return this.findById(doc._id);
  },

  async findAll({ organiserId = null } = {}) {
    const query = {};
    if (organiserId) {
      assertValidId(organiserId, 'organiser');
      query.organiser = organiserId;
    }

    const docs = await Club.find(query)
      .populate('organiser', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    const clubIds = docs.map((d) => d._id);
    const counts = await Event.aggregate([
      { $match: { club: { $in: clubIds } } },
      { $group: { _id: '$club', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    return docs.map((d) => mapClub(d, countMap.get(String(d._id)) || 0));
  },

  async findById(id) {
    assertValidId(id, 'club');
    const doc = await Club.findById(id).populate('organiser', 'name email').lean();
    if (!doc) return null;
    const eventCount = await Event.countDocuments({ club: doc._id });
    return mapClub(doc, eventCount);
  },

  async update(id, { name, description, category, organiserId }) {
    assertValidId(id, 'club');
    const update = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (category !== undefined) update.category = category;
    if (organiserId !== undefined) {
      assertValidId(organiserId, 'organiser');
      update.organiser = organiserId;
    }

    const doc = await Club.findByIdAndUpdate(id, update, { new: true, runValidators: true })
      .populate('organiser', 'name email')
      .lean();
    if (!doc) return null;
    const eventCount = await Event.countDocuments({ club: doc._id });
    return mapClub(doc, eventCount);
  },

  async remove(id) {
    assertValidId(id, 'club');
    const doc = await Club.findByIdAndDelete(id);
    if (!doc) return false;
    await Event.deleteMany({ club: doc._id });
    return true;
  },

  async countAll() {
    return Club.countDocuments();
  },
};

module.exports = clubRepo;
