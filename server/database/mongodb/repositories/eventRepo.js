/**
 * Module Owners:
 * - Gongupally Spandana (Event CRUD & Poster path)
 * - Jayavarapu Navya Sree (GET /api/events query, filtering, sorting, pagination)
 * MongoDB Mongoose repository for events with populate(), aggregation for real seatsLeft, and pagination.
 */
const mongoose = require('mongoose');
const Event = require('../../../models/Event');
const TicketType = require('../../../models/TicketType');
const Registration = require('../../../models/Registration');
const Club = require('../../../models/Club');
const AppError = require('../../../utils/AppError');

function assertValidId(id, label = 'event') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapEvent(doc, totalCapacity = 0, registeredCount = 0) {
  if (!doc) return null;
  const club = doc.club && typeof doc.club === 'object' && doc.club._id ? doc.club : null;
  const creator = doc.createdBy && typeof doc.createdBy === 'object' && doc.createdBy._id ? doc.createdBy : null;
  return {
    id: String(doc._id),
    clubId: club ? String(club._id) : String(doc.club),
    clubName: club ? club.name : doc.clubName || null,
    clubOrganiserId: club && club.organiser ? String(club.organiser) : doc.clubOrganiserId ? String(doc.clubOrganiserId) : null,
    createdBy: creator ? String(creator._id) : String(doc.createdBy),
    creatorName: creator ? creator.name : doc.creatorName || null,
    title: doc.title,
    description: doc.description,
    category: doc.category,
    venue: doc.venue,
    eventDate: doc.eventDate ? new Date(doc.eventDate).toISOString() : null,
    registrationDeadline: doc.registrationDeadline ? new Date(doc.registrationDeadline).toISOString() : null,
    status: doc.status,
    posterPath: doc.posterPath || null,
    totalCapacity,
    registeredCount,
    seatsLeft: Math.max(0, totalCapacity - registeredCount),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

async function computeCapacitiesMap(eventIds) {
  if (!eventIds || eventIds.length === 0) return new Map();
  const objectIds = eventIds.map((id) => new mongoose.Types.ObjectId(id));

  const [ticketAgg, regAgg] = await Promise.all([
    TicketType.aggregate([
      { $match: { event: { $in: objectIds } } },
      { $group: { _id: '$event', totalCapacity: { $sum: '$quantity' } } },
    ]),
    Registration.aggregate([
      { $match: { event: { $in: objectIds }, status: 'confirmed' } },
      { $group: { _id: '$event', registeredCount: { $sum: 1 } } },
    ]),
  ]);

  const map = new Map();
  for (const id of eventIds) {
    map.set(String(id), { totalCapacity: 0, registeredCount: 0 });
  }
  for (const row of ticketAgg) {
    const entry = map.get(String(row._id)) || { totalCapacity: 0, registeredCount: 0 };
    entry.totalCapacity = Number(row.totalCapacity || 0);
    map.set(String(row._id), entry);
  }
  for (const row of regAgg) {
    const entry = map.get(String(row._id)) || { totalCapacity: 0, registeredCount: 0 };
    entry.registeredCount = Number(row.registeredCount || 0);
    map.set(String(row._id), entry);
  }
  return map;
}

const eventRepo = {
  async create({
    clubId,
    createdBy,
    title,
    description,
    category,
    venue,
    eventDate,
    registrationDeadline,
    status = 'draft',
    posterPath = null,
  }) {
    assertValidId(clubId, 'club');
    assertValidId(createdBy, 'user');
    const doc = await Event.create({
      club: clubId,
      createdBy,
      title,
      description,
      category,
      venue,
      eventDate,
      registrationDeadline,
      status,
      posterPath,
    });
    return this.findById(doc._id);
  },

  async findById(id) {
    assertValidId(id, 'event');
    const doc = await Event.findById(id)
      .populate('club', 'name organiser')
      .populate('createdBy', 'name')
      .lean();
    if (!doc) return null;
    const capMap = await computeCapacitiesMap([doc._id]);
    const cap = capMap.get(String(doc._id)) || { totalCapacity: 0, registeredCount: 0 };
    return mapEvent(doc, cap.totalCapacity, cap.registeredCount);
  },

  async queryEvents({
    search,
    club,
    category,
    startDate,
    endDate,
    status,
    sortBy = 'date',
    order = 'asc',
    page = 1,
    limit = 10,
    viewerRole = 'attendee',
    viewerId = null,
  }) {
    const match = {};

    if (viewerRole === 'attendee') {
      match.status = 'published';
    } else if (viewerRole === 'organiser' && viewerId) {
      assertValidId(viewerId, 'user');
      const orgObjId = new mongoose.Types.ObjectId(viewerId);
      const ownedClubIds = await Club.find({ organiser: orgObjId }).distinct('_id');
      if (status) {
        if (status === 'published') {
          match.status = 'published';
        } else {
          match.status = status;
          match.$or = [{ createdBy: orgObjId }, { club: { $in: ownedClubIds } }];
        }
      } else {
        match.$or = [
          { status: 'published' },
          { createdBy: orgObjId },
          { club: { $in: ownedClubIds } },
        ];
      }
    } else if (status) {
      match.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      const searchCond = [{ title: regex }, { description: regex }];
      if (match.$or) {
        match.$and = [{ $or: match.$or }, { $or: searchCond }];
        delete match.$or;
      } else {
        match.$or = searchCond;
      }
    }

    if (club) {
      assertValidId(club, 'club');
      match.club = new mongoose.Types.ObjectId(club);
    }

    if (category) {
      match.category = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    }

    if (startDate || endDate) {
      match.eventDate = {};
      if (startDate) {
        match.eventDate.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        if (endDate.length <= 10) {
          end.setUTCHours(23, 59, 59, 999);
        }
        match.eventDate.$lte = end;
      }
    }

    const direction = order.toLowerCase() === 'desc' ? -1 : 1;
    const sortStage =
      sortBy === 'seatsLeft'
        ? { seatsLeft: direction, _id: 1 }
        : { eventDate: direction, _id: 1 };

    const skip = (page - 1) * limit;

    const [aggResult] = await Event.aggregate([
      { $match: match },
      {
        $lookup: {
          from: 'clubs',
          localField: 'club',
          foreignField: '_id',
          as: 'clubDoc',
        },
      },
      { $unwind: { path: '$clubDoc', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'users',
          localField: 'createdBy',
          foreignField: '_id',
          as: 'creatorDoc',
        },
      },
      { $unwind: { path: '$creatorDoc', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'tickettypes',
          localField: '_id',
          foreignField: 'event',
          as: 'ticketDocs',
        },
      },
      {
        $lookup: {
          from: 'registrations',
          let: { eventId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [{ $eq: ['$event', '$$eventId'] }, { $eq: ['$status', 'confirmed'] }],
                },
              },
            },
            { $count: 'count' },
          ],
          as: 'regStats',
        },
      },
      {
        $addFields: {
          totalCapacity: { $sum: '$ticketDocs.quantity' },
          registeredCount: {
            $ifNull: [{ $arrayElemAt: ['$regStats.count', 0] }, 0],
          },
        },
      },
      {
        $addFields: {
          seatsLeft: {
            $max: [0, { $subtract: ['$totalCapacity', '$registeredCount'] }],
          },
        },
      },
      { $sort: sortStage },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [{ $skip: skip }, { $limit: limit }],
        },
      },
    ]);

    const total = aggResult && aggResult.metadata[0] ? aggResult.metadata[0].total : 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const events = (aggResult ? aggResult.data : []).map((row) =>
      mapEvent(
        {
          ...row,
          club: row.clubDoc || row.club,
          createdBy: row.creatorDoc || row.createdBy,
        },
        row.totalCapacity,
        row.registeredCount
      )
    );

    return {
      events,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  },

  async findPublicUpcoming(limit = 6) {
    const docs = await Event.find({ status: 'published' })
      .populate('club', 'name organiser')
      .populate('createdBy', 'name')
      .sort({ eventDate: 1 })
      .limit(limit)
      .lean();
    const capMap = await computeCapacitiesMap(docs.map((d) => d._id));
    return docs.map((d) => {
      const cap = capMap.get(String(d._id)) || { totalCapacity: 0, registeredCount: 0 };
      return mapEvent(d, cap.totalCapacity, cap.registeredCount);
    });
  },

  async update(id, fields) {
    assertValidId(id, 'event');
    const update = {};
    if (fields.clubId !== undefined) {
      assertValidId(fields.clubId, 'club');
      update.club = fields.clubId;
    }
    if (fields.title !== undefined) update.title = fields.title;
    if (fields.description !== undefined) update.description = fields.description;
    if (fields.category !== undefined) update.category = fields.category;
    if (fields.venue !== undefined) update.venue = fields.venue;
    if (fields.eventDate !== undefined) update.eventDate = fields.eventDate;
    if (fields.registrationDeadline !== undefined) update.registrationDeadline = fields.registrationDeadline;
    if (fields.status !== undefined) update.status = fields.status;
    if (fields.posterPath !== undefined) update.posterPath = fields.posterPath;

    const doc = await Event.findByIdAndUpdate(id, update, { new: true, runValidators: true });
    if (!doc) return null;
    return this.findById(doc._id);
  },

  async remove(id) {
    assertValidId(id, 'event');
    const doc = await Event.findByIdAndDelete(id);
    if (!doc) return false;
    await Promise.all([
      TicketType.deleteMany({ event: doc._id }),
      Registration.deleteMany({ event: doc._id }),
    ]);
    return true;
  },

  async countAll() {
    return Event.countDocuments();
  },
};

module.exports = eventRepo;
