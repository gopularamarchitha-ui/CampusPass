/**
 * Module Owners:
 * - Gongupally Spandana (Event CRUD & Poster path)
 * - Jayavarapu Navya Sree (GET /api/events query, filtering, sorting, pagination)
 * SQLite repository for events using parameterized JOIN queries and real capacity calculations.
 */
const { getSQLiteDb } = require('../connection');

function mapEvent(row) {
  if (!row) return null;
  const totalCapacity = Number(row.total_capacity || 0);
  const registeredCount = Number(row.registered_count || 0);
  return {
    id: String(row.id),
    clubId: String(row.club_id),
    clubName: row.club_name || null,
    clubOrganiserId: row.club_organiser_id ? String(row.club_organiser_id) : null,
    createdBy: String(row.created_by),
    creatorName: row.creator_name || null,
    title: row.title,
    description: row.description,
    category: row.category,
    venue: row.venue,
    eventDate: row.event_date,
    registrationDeadline: row.registration_deadline,
    status: row.status,
    posterPath: row.poster_path || null,
    totalCapacity,
    registeredCount,
    seatsLeft: Math.max(0, totalCapacity - registeredCount),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const BASE_EVENT_SELECT = `
  SELECT e.*,
         c.name AS club_name,
         c.organiser_id AS club_organiser_id,
         u.name AS creator_name,
         COALESCE((SELECT SUM(tt.quantity) FROM ticket_types tt WHERE tt.event_id = e.id), 0) AS total_capacity,
         COALESCE((SELECT COUNT(r.id) FROM registrations r WHERE r.event_id = e.id AND r.status = 'confirmed'), 0) AS registered_count,
         (
           COALESCE((SELECT SUM(tt.quantity) FROM ticket_types tt WHERE tt.event_id = e.id), 0) -
           COALESCE((SELECT COUNT(r.id) FROM registrations r WHERE r.event_id = e.id AND r.status = 'confirmed'), 0)
         ) AS seats_left
  FROM events e
  INNER JOIN clubs c ON c.id = e.club_id
  INNER JOIN users u ON u.id = e.created_by
`;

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
    const db = getSQLiteDb();
    const result = await db.run(
      `INSERT INTO events
        (club_id, created_by, title, description, category, venue, event_date, registration_deadline, status, poster_path)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [clubId, createdBy, title, description, category, venue, eventDate, registrationDeadline, status, posterPath]
    );
    return this.findById(result.lastID);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(`${BASE_EVENT_SELECT} WHERE e.id = ?`, [id]);
    return mapEvent(row);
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
    const db = getSQLiteDb();
    const conditions = [];
    const params = [];

    if (viewerRole === 'attendee') {
      conditions.push(`e.status = 'published'`);
    } else if (viewerRole === 'organiser' && viewerId) {
      if (status) {
        if (status === 'published') {
          conditions.push(`e.status = 'published'`);
        } else {
          conditions.push(`(e.status = ? AND (c.organiser_id = ? OR e.created_by = ?))`);
          params.push(status, viewerId, viewerId);
        }
      } else {
        conditions.push(`(e.status = 'published' OR c.organiser_id = ? OR e.created_by = ?)`);
        params.push(viewerId, viewerId);
      }
    } else if (status) {
      conditions.push(`e.status = ?`);
      params.push(status);
    }

    if (search) {
      conditions.push(`(LOWER(e.title) LIKE LOWER(?) OR LOWER(e.description) LIKE LOWER(?))`);
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern);
    }

    if (club) {
      conditions.push(`e.club_id = ?`);
      params.push(club);
    }

    if (category) {
      conditions.push(`LOWER(e.category) = LOWER(?)`);
      params.push(category.trim());
    }

    if (startDate) {
      conditions.push(`date(e.event_date) >= date(?)`);
      params.push(startDate);
    }

    if (endDate) {
      conditions.push(`date(e.event_date) <= date(?)`);
      params.push(endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const direction = order.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const orderColumn = sortBy === 'seatsLeft' ? 'seats_left' : 'e.event_date';
    const offset = (page - 1) * limit;

    const countRow = await db.get(
      `SELECT COUNT(*) AS total
       FROM events e
       INNER JOIN clubs c ON c.id = e.club_id
       ${whereClause}`,
      params
    );
    const total = Number(countRow ? countRow.total : 0);

    const rows = await db.all(
      `${BASE_EVENT_SELECT}
       ${whereClause}
       ORDER BY ${orderColumn} ${direction}, e.id ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      events: rows.map(mapEvent),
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
    const db = getSQLiteDb();
    const rows = await db.all(
      `${BASE_EVENT_SELECT}
       WHERE e.status = 'published'
       ORDER BY e.event_date ASC
       LIMIT ?`,
      [limit]
    );
    return rows.map(mapEvent);
  },

  async update(id, fields) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE events
       SET club_id = COALESCE(?, club_id),
           title = COALESCE(?, title),
           description = COALESCE(?, description),
           category = COALESCE(?, category),
           venue = COALESCE(?, venue),
           event_date = COALESCE(?, event_date),
           registration_deadline = COALESCE(?, registration_deadline),
           status = COALESCE(?, status),
           poster_path = COALESCE(?, poster_path),
           updated_at = datetime('now')
       WHERE id = ?`,
      [
        fields.clubId ?? null,
        fields.title ?? null,
        fields.description ?? null,
        fields.category ?? null,
        fields.venue ?? null,
        fields.eventDate ?? null,
        fields.registrationDeadline ?? null,
        fields.status ?? null,
        fields.posterPath ?? null,
        id,
      ]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const db = getSQLiteDb();
    const result = await db.run(`DELETE FROM events WHERE id = ?`, [id]);
    return result.changes > 0;
  },

  async countAll() {
    const db = getSQLiteDb();
    const row = await db.get(`SELECT COUNT(*) AS total FROM events`);
    return row ? row.total : 0;
  },
};

module.exports = eventRepo;
