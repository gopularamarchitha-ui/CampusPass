/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 * SQLite repository for registrations with atomic BEGIN IMMEDIATE transactions
 * to prevent duplicate registrations and overbooking under concurrency.
 */
const { getSQLiteDb, withSQLiteTransaction } = require('../connection');
const AppError = require('../../../utils/AppError');
const { generateTicketCode } = require('../../../utils/ticketCode');

function mapRegistration(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    eventTitle: row.event_title || null,
    eventDate: row.event_date || null,
    eventVenue: row.event_venue || null,
    eventStatus: row.event_status || null,
    clubName: row.club_name || null,
    ticketTypeId: String(row.ticket_type_id),
    ticketTypeName: row.ticket_type_name || null,
    ticketPrice: row.ticket_price !== undefined ? Number(row.ticket_price) : 0,
    userId: String(row.user_id),
    attendeeName: row.attendee_name || null,
    attendeeEmail: row.attendee_email || null,
    studentId: row.student_id || null,
    department: row.department || null,
    ticketCode: row.ticket_code,
    status: row.status,
    registeredAt: row.registered_at,
    checkedIn: Boolean(row.check_in_id),
    checkedInAt: row.checked_in_at || null,
  };
}

const BASE_REG_SELECT = `
  SELECT r.*,
         e.title AS event_title,
         e.event_date AS event_date,
         e.venue AS event_venue,
         e.status AS event_status,
         c.name AS club_name,
         tt.name AS ticket_type_name,
         tt.price AS ticket_price,
         u.name AS attendee_name,
         u.email AS attendee_email,
         u.student_id AS student_id,
         u.department AS department,
         ci.id AS check_in_id,
         ci.checked_in_at AS checked_in_at
  FROM registrations r
  INNER JOIN events e ON e.id = r.event_id
  INNER JOIN clubs c ON c.id = e.club_id
  INNER JOIN ticket_types tt ON tt.id = r.ticket_type_id
  INNER JOIN users u ON u.id = r.user_id
  LEFT JOIN check_ins ci ON ci.registration_id = r.id
`;

const registrationRepo = {
  async createAtomic({ eventId, ticketTypeId, userId }) {
    const newId = await withSQLiteTransaction(async (db) => {
      const event = await db.get(`SELECT * FROM events WHERE id = ?`, [eventId]);
      if (!event) {
        throw new AppError('Event not found.', 404);
      }
      if (event.status !== 'published') {
        throw new AppError('Registrations are only allowed for published events.', 400);
      }
      if (new Date(event.registration_deadline).getTime() < Date.now()) {
        throw new AppError('Registration deadline for this event has passed.', 400);
      }

      const ticketType = await db.get(
        `SELECT * FROM ticket_types WHERE id = ? AND event_id = ?`,
        [ticketTypeId, eventId]
      );
      if (!ticketType) {
        throw new AppError('Selected ticket type does not belong to this event.', 400);
      }

      const existing = await db.get(
        `SELECT id FROM registrations WHERE event_id = ? AND user_id = ? AND status = 'confirmed'`,
        [eventId, userId]
      );
      if (existing) {
        throw new AppError('You already have an active registration for this event.', 409);
      }

      const soldRow = await db.get(
        `SELECT COUNT(*) AS sold FROM registrations WHERE ticket_type_id = ? AND status = 'confirmed'`,
        [ticketTypeId]
      );
      const soldCount = Number(soldRow ? soldRow.sold : 0);
      if (soldCount >= ticketType.quantity) {
        throw new AppError('This ticket type is sold out.', 409);
      }

      const ticketCode = generateTicketCode(eventId);
      const result = await db.run(
        `INSERT INTO registrations (event_id, ticket_type_id, user_id, ticket_code, status)
         VALUES (?, ?, ?, ?, 'confirmed')`,
        [eventId, ticketTypeId, userId, ticketCode]
      );
      return result.lastID;
    });

    return this.findById(newId);
  },

  async findAll({ eventId = null, userId = null, organiserId = null } = {}) {
    const db = getSQLiteDb();
    const conditions = [];
    const params = [];

    if (eventId) {
      conditions.push('r.event_id = ?');
      params.push(eventId);
    }
    if (userId) {
      conditions.push('r.user_id = ?');
      params.push(userId);
    }
    if (organiserId) {
      conditions.push('(c.organiser_id = ? OR e.created_by = ?)');
      params.push(organiserId, organiserId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db.all(
      `${BASE_REG_SELECT} ${whereClause} ORDER BY r.registered_at DESC, r.id DESC`,
      params
    );
    return rows.map(mapRegistration);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(`${BASE_REG_SELECT} WHERE r.id = ?`, [id]);
    return mapRegistration(row);
  },

  async findByTicketCode(ticketCode) {
    const db = getSQLiteDb();
    const row = await db.get(`${BASE_REG_SELECT} WHERE UPPER(r.ticket_code) = UPPER(?)`, [ticketCode]);
    return mapRegistration(row);
  },

  async update(id, { status, ticketTypeId }) {
    const updatedId = await withSQLiteTransaction(async (db) => {
      const current = await db.get(`SELECT * FROM registrations WHERE id = ?`, [id]);
      if (!current) {
        return null;
      }

      if (ticketTypeId && String(ticketTypeId) !== String(current.ticket_type_id)) {
        const targetTicket = await db.get(
          `SELECT * FROM ticket_types WHERE id = ? AND event_id = ?`,
          [ticketTypeId, current.event_id]
        );
        if (!targetTicket) {
          throw new AppError('Target ticket type does not belong to this event.', 400);
        }
        const soldRow = await db.get(
          `SELECT COUNT(*) AS sold FROM registrations WHERE ticket_type_id = ? AND status = 'confirmed'`,
          [ticketTypeId]
        );
        if (Number(soldRow ? soldRow.sold : 0) >= targetTicket.quantity) {
          throw new AppError('Target ticket type is sold out.', 409);
        }
      }

      await db.run(
        `UPDATE registrations
         SET status = COALESCE(?, status),
             ticket_type_id = COALESCE(?, ticket_type_id)
         WHERE id = ?`,
        [status ?? null, ticketTypeId ?? null, id]
      );
      return id;
    });
    if (!updatedId) return null;
    return this.findById(updatedId);
  },

  async remove(id) {
    const db = getSQLiteDb();
    const result = await db.run(`DELETE FROM registrations WHERE id = ?`, [id]);
    return result.changes > 0;
  },

  /**
   * Batch fetcher used by the Readable stream for CSV export (never loads full table into memory).
   */
  async fetchAttendeesBatch(eventId, limit, offset) {
    const db = getSQLiteDb();
    const rows = await db.all(
      `SELECT r.id AS registration_id,
              u.name AS attendee_name,
              u.email AS attendee_email,
              COALESCE(u.student_id, '') AS student_id,
              COALESCE(u.department, '') AS department,
              r.ticket_code,
              tt.name AS ticket_type,
              r.status AS registration_status,
              r.registered_at,
              CASE WHEN ci.id IS NOT NULL THEN 'Checked In' ELSE 'Pending' END AS check_in_status
       FROM registrations r
       INNER JOIN users u ON u.id = r.user_id
       INNER JOIN ticket_types tt ON tt.id = r.ticket_type_id
       LEFT JOIN check_ins ci ON ci.registration_id = r.id
       WHERE r.event_id = ?
       ORDER BY r.id ASC
       LIMIT ? OFFSET ?`,
      [eventId, limit, offset]
    );
    return rows;
  },

  async countAll() {
    const db = getSQLiteDb();
    const row = await db.get(`SELECT COUNT(*) AS total FROM registrations WHERE status = 'confirmed'`);
    return row ? row.total : 0;
  },
};

module.exports = registrationRepo;
