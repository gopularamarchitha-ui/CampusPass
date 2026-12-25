/**
 * Module Owner: Gongupally Spandana (Database & Models)
 * MongoDB Mongoose repository for check-ins using populate() and aggregation stats.
 */
const mongoose = require('mongoose');
const CheckIn = require('../../../models/CheckIn');
const Registration = require('../../../models/Registration');
const Event = require('../../../models/Event');
const AppError = require('../../../utils/AppError');

function assertValidId(id, label = 'check-in') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function mapCheckIn(doc) {
  if (!doc) return null;
  const reg = doc.registration && typeof doc.registration === 'object' ? doc.registration : null;
  const ev = doc.event && typeof doc.event === 'object' ? doc.event : null;
  const staff = doc.checkedInBy && typeof doc.checkedInBy === 'object' ? doc.checkedInBy : null;
  const att = reg && reg.user && typeof reg.user === 'object' ? reg.user : null;
  const tt = reg && reg.ticketType && typeof reg.ticketType === 'object' ? reg.ticketType : null;

  return {
    id: String(doc._id),
    registrationId: reg ? String(reg._id) : String(doc.registration),
    ticketCode: reg ? reg.ticketCode : null,
    eventId: ev ? String(ev._id) : String(doc.event),
    eventTitle: ev ? ev.title : null,
    attendeeId: att ? String(att._id) : null,
    attendeeName: att ? att.name : null,
    attendeeEmail: att ? att.email : null,
    studentId: att ? att.studentId || null : null,
    ticketTypeName: tt ? tt.name : null,
    checkedInBy: staff ? String(staff._id) : String(doc.checkedInBy),
    checkedInByName: staff ? staff.name : null,
    checkedInAt: doc.checkedInAt ? new Date(doc.checkedInAt).toISOString() : null,
    notes: doc.notes || '',
  };
}

const checkInRepo = {
  async create({ registrationId, eventId, checkedInBy, notes = '' }) {
    assertValidId(registrationId, 'registration');
    assertValidId(eventId, 'event');
    assertValidId(checkedInBy, 'user');
    const doc = await CheckIn.create({
      registration: registrationId,
      event: eventId,
      checkedInBy,
      notes,
    });
    return this.findById(doc._id);
  },

  async findAll({ eventId = null, organiserId = null } = {}) {
    const query = {};
    if (eventId) {
      assertValidId(eventId, 'event');
      query.event = eventId;
    }

    let docs = await CheckIn.find(query)
      .populate({
        path: 'registration',
        select: 'ticketCode user ticketType',
        populate: [
          { path: 'user', select: 'name email studentId' },
          { path: 'ticketType', select: 'name' },
        ],
      })
      .populate({
        path: 'event',
        select: 'title createdBy club',
        populate: { path: 'club', select: 'organiser' },
      })
      .populate('checkedInBy', 'name')
      .sort({ checkedInAt: -1 })
      .lean();

    if (organiserId) {
      const orgStr = String(organiserId);
      docs = docs.filter(
        (d) =>
          d.event &&
          (String(d.event.createdBy) === orgStr ||
            (d.event.club && String(d.event.club.organiser) === orgStr))
      );
    }

    return docs.map(mapCheckIn);
  },

  async findById(id) {
    assertValidId(id, 'check-in');
    const doc = await CheckIn.findById(id)
      .populate({
        path: 'registration',
        select: 'ticketCode user ticketType',
        populate: [
          { path: 'user', select: 'name email studentId' },
          { path: 'ticketType', select: 'name' },
        ],
      })
      .populate('event', 'title')
      .populate('checkedInBy', 'name')
      .lean();
    return mapCheckIn(doc);
  },

  async findByRegistrationId(registrationId) {
    assertValidId(registrationId, 'registration');
    const doc = await CheckIn.findOne({ registration: registrationId })
      .populate({
        path: 'registration',
        select: 'ticketCode user ticketType',
        populate: [
          { path: 'user', select: 'name email studentId' },
          { path: 'ticketType', select: 'name' },
        ],
      })
      .populate('event', 'title')
      .populate('checkedInBy', 'name')
      .lean();
    return mapCheckIn(doc);
  },

  async update(id, { notes }) {
    assertValidId(id, 'check-in');
    const doc = await CheckIn.findByIdAndUpdate(
      id,
      { notes: notes ?? '' },
      { new: true, runValidators: true }
    );
    if (!doc) return null;
    return this.findById(doc._id);
  },

  async remove(id) {
    assertValidId(id, 'check-in');
    const doc = await CheckIn.findByIdAndDelete(id);
    return Boolean(doc);
  },

  async getEventStats(eventId) {
    assertValidId(eventId, 'event');
    const ev = await Event.findById(eventId).lean();
    if (!ev) return null;
    const [totalConfirmed, totalCheckedIn] = await Promise.all([
      Registration.countDocuments({ event: eventId, status: 'confirmed' }),
      CheckIn.countDocuments({ event: eventId }),
    ]);
    return {
      eventId: String(ev._id),
      eventTitle: ev.title,
      totalConfirmed,
      totalCheckedIn,
      pendingCheckIn: Math.max(0, totalConfirmed - totalCheckedIn),
      checkInRate: totalConfirmed > 0 ? Number(((totalCheckedIn / totalConfirmed) * 100).toFixed(1)) : 0,
    };
  },

  async countAll() {
    return CheckIn.countDocuments();
  },
};

module.exports = checkInRepo;
