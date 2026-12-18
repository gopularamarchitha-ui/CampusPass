/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 * MongoDB Mongoose repository for registrations with atomic conditional reservation
 * on TicketType ($expr: { $lt: ['$soldCount', '$quantity'] }) to prevent overbooking.
 */
const mongoose = require('mongoose');
const Event = require('../../../models/Event');
const TicketType = require('../../../models/TicketType');
const Registration = require('../../../models/Registration');
const CheckIn = require('../../../models/CheckIn');
const AppError = require('../../../utils/AppError');
const { generateTicketCode } = require('../../../utils/ticketCode');

function assertValidId(id, label = 'registration') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function mapRegistration(doc, checkInDoc = null) {
  if (!doc) return null;
  const ev = doc.event && typeof doc.event === 'object' && doc.event._id ? doc.event : null;
  const tt = doc.ticketType && typeof doc.ticketType === 'object' && doc.ticketType._id ? doc.ticketType : null;
  const u = doc.user && typeof doc.user === 'object' && doc.user._id ? doc.user : null;
  const club = ev && ev.club && typeof ev.club === 'object' ? ev.club : null;

  return {
    id: String(doc._id),
    eventId: ev ? String(ev._id) : String(doc.event),
    eventTitle: ev ? ev.title : null,
    eventDate: ev && ev.eventDate ? new Date(ev.eventDate).toISOString() : null,
    eventVenue: ev ? ev.venue : null,
    eventStatus: ev ? ev.status : null,
    clubName: club ? club.name : null,
    ticketTypeId: tt ? String(tt._id) : String(doc.ticketType),
    ticketTypeName: tt ? tt.name : null,
    ticketPrice: tt ? Number(tt.price) : 0,
    userId: u ? String(u._id) : String(doc.user),
    attendeeName: u ? u.name : null,
    attendeeEmail: u ? u.email : null,
    studentId: u ? u.studentId || null : null,
    department: u ? u.department || null : null,
    ticketCode: doc.ticketCode,
    status: doc.status,
    registeredAt: doc.registeredAt ? new Date(doc.registeredAt).toISOString() : null,
    checkedIn: Boolean(checkInDoc),
    checkedInAt: checkInDoc && checkInDoc.checkedInAt ? new Date(checkInDoc.checkedInAt).toISOString() : null,
  };
}

async function attachCheckIns(docs) {
  if (!docs || docs.length === 0) return [];
  const regIds = docs.map((d) => d._id);
  const checkIns = await CheckIn.find({ registration: { $in: regIds } }).lean();
  const ciMap = new Map(checkIns.map((ci) => [String(ci.registration), ci]));
  return docs.map((d) => mapRegistration(d, ciMap.get(String(d._id)) || null));
}

const registrationRepo = {
  async createAtomic({ eventId, ticketTypeId, userId }) {
    assertValidId(eventId, 'event');
    assertValidId(ticketTypeId, 'ticket type');
    assertValidId(userId, 'user');

    const event = await Event.findById(eventId).lean();
    if (!event) {
      throw new AppError('Event not found.', 404);
    }
    if (event.status !== 'published') {
      throw new AppError('Registrations are only allowed for published events.', 400);
    }
    if (new Date(event.registrationDeadline).getTime() < Date.now()) {
      throw new AppError('Registration deadline for this event has passed.', 400);
    }

    const ticketTypeExists = await TicketType.findOne({ _id: ticketTypeId, event: eventId }).lean();
    if (!ticketTypeExists) {
      throw new AppError('Selected ticket type does not belong to this event.', 400);
    }

    const existing = await Registration.findOne({
      event: eventId,
      user: userId,
      status: 'confirmed',
    }).lean();
    if (existing) {
      throw new AppError('You already have an active registration for this event.', 409);
    }

    // Atomic conditional seat reservation on TicketType prevents concurrent overbooking
    const reserved = await TicketType.findOneAndUpdate(
      { _id: ticketTypeId, event: eventId, $expr: { $lt: ['$soldCount', '$quantity'] } },
      { $inc: { soldCount: 1 } },
      { new: true }
    );
    if (!reserved) {
      throw new AppError('This ticket type is sold out.', 409);
    }

    try {
      const ticketCode = generateTicketCode(eventId);
      const doc = await Registration.create({
        event: eventId,
        ticketType: ticketTypeId,
        user: userId,
        ticketCode,
        status: 'confirmed',
      });
      return this.findById(doc._id);
    } catch (err) {
      await TicketType.updateOne({ _id: ticketTypeId }, { $inc: { soldCount: -1 } });
      throw err;
    }
  },

  async findAll({ eventId = null, userId = null, organiserId = null } = {}) {
    const query = {};
    if (eventId) {
      assertValidId(eventId, 'event');
      query.event = eventId;
    }
    if (userId) {
      assertValidId(userId, 'user');
      query.user = userId;
    }

    let docs = await Registration.find(query)
      .populate({
        path: 'event',
        select: 'title eventDate venue status club createdBy',
        populate: { path: 'club', select: 'name organiser' },
      })
      .populate('ticketType', 'name price')
      .populate('user', 'name email studentId department')
      .sort({ registeredAt: -1 })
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

    return attachCheckIns(docs);
  },

  async findById(id) {
    assertValidId(id, 'registration');
    const doc = await Registration.findById(id)
      .populate({
        path: 'event',
        select: 'title eventDate venue status club createdBy',
        populate: { path: 'club', select: 'name organiser' },
      })
      .populate('ticketType', 'name price')
      .populate('user', 'name email studentId department')
      .lean();
    if (!doc) return null;
    const [mapped] = await attachCheckIns([doc]);
    return mapped;
  },

  async findByTicketCode(ticketCode) {
    const doc = await Registration.findOne({ ticketCode: ticketCode.toUpperCase() })
      .populate({
        path: 'event',
        select: 'title eventDate venue status club createdBy',
        populate: { path: 'club', select: 'name organiser' },
      })
      .populate('ticketType', 'name price')
      .populate('user', 'name email studentId department')
      .lean();
    if (!doc) return null;
    const [mapped] = await attachCheckIns([doc]);
    return mapped;
  },

  async update(id, { status, ticketTypeId }) {
    assertValidId(id, 'registration');
    const current = await Registration.findById(id);
    if (!current) return null;

    if (ticketTypeId && String(ticketTypeId) !== String(current.ticketType)) {
      assertValidId(ticketTypeId, 'ticket type');
      const reserved = await TicketType.findOneAndUpdate(
        { _id: ticketTypeId, event: current.event, $expr: { $lt: ['$soldCount', '$quantity'] } },
        { $inc: { soldCount: 1 } },
        { new: true }
      );
      if (!reserved) {
        throw new AppError('Target ticket type is invalid or sold out.', 409);
      }
      if (current.status === 'confirmed') {
        await TicketType.updateOne({ _id: current.ticketType }, { $inc: { soldCount: -1 } });
      }
      current.ticketType = ticketTypeId;
    }

    if (status && status !== current.status) {
      if (status === 'cancelled' && current.status === 'confirmed') {
        await TicketType.updateOne({ _id: current.ticketType }, { $inc: { soldCount: -1 } });
      } else if (status === 'confirmed' && current.status === 'cancelled') {
        const reserved = await TicketType.findOneAndUpdate(
          { _id: current.ticketType, $expr: { $lt: ['$soldCount', '$quantity'] } },
          { $inc: { soldCount: 1 } },
          { new: true }
        );
        if (!reserved) {
          throw new AppError('Cannot reactivate registration: ticket type is sold out.', 409);
        }
      }
      current.status = status;
    }

    await current.save();
    return this.findById(current._id);
  },

  async remove(id) {
    assertValidId(id, 'registration');
    const doc = await Registration.findByIdAndDelete(id);
    if (!doc) return false;
    if (doc.status === 'confirmed') {
      await TicketType.updateOne({ _id: doc.ticketType }, { $inc: { soldCount: -1 } });
    }
    await CheckIn.deleteMany({ registration: doc._id });
    return true;
  },

  async fetchAttendeesBatch(eventId, limit, offset) {
    assertValidId(eventId, 'event');
    const docs = await Registration.find({ event: eventId })
      .sort({ _id: 1 })
      .skip(offset)
      .limit(limit)
      .populate('user', 'name email studentId department')
      .populate('ticketType', 'name')
      .lean();

    const regIds = docs.map((d) => d._id);
    const checkIns = await CheckIn.find({ registration: { $in: regIds } }).lean();
    const ciSet = new Set(checkIns.map((c) => String(c.registration)));

    return docs.map((d) => ({
      registration_id: String(d._id),
      attendee_name: d.user ? d.user.name : '',
      attendee_email: d.user ? d.user.email : '',
      student_id: d.user ? d.user.studentId || '' : '',
      department: d.user ? d.user.department || '' : '',
      ticket_code: d.ticketCode,
      ticket_type: d.ticketType ? d.ticketType.name : '',
      registration_status: d.status,
      check_in_status: ciSet.has(String(d._id)) ? 'Checked In' : 'Pending',
      registered_at: d.registeredAt ? new Date(d.registeredAt).toISOString() : '',
    }));
  },

  async countAll() {
    return Registration.countDocuments({ status: 'confirmed' });
  },
};

module.exports = registrationRepo;
