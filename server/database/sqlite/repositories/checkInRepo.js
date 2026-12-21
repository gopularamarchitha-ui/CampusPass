/**
 * Module Owner: Gongupally Spandana (Database & Models)
 * SQLite repository for check-ins with duplicate check-in prevention and stats JOIN queries.
 */
const { getSQLiteDb } = require('../connection');

function mapCheckIn(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    registrationId: String(row.registration_id),
    ticketCode: row.ticket_code,
    eventId: String(row.event_id),
    eventTitle: row.event_title || null,
    attendeeId: row.attendee_id ? String(row.attendee_id) : null,
    attendeeName: row.attendee_name || null,
    attendeeEmail: row.attendee_email || null,
    studentId: row.student_id || null,
    ticketTypeName: row.ticket_type_name || null,
    checkedInBy: String(row.checked_in_by),
    checkedInByName: row.checked_in_by_name || null,
    checkedInAt: row.checked_in_at,
    notes: row.notes || '',
  };
}

const BASE_CHECKIN_SELECT = `
  SELECT ci.*,
         r.ticket_code,
         r.user_id AS attendee_id,
         e.title AS event_title,
         att.name AS attendee_name,
         att.email AS attendee_email,
         att.student_id AS student_id,
         tt.name AS ticket_type_name,
         staff.name AS checked_in_by_name
  FROM check_ins ci
  INNER JOIN registrations r ON r.id = ci.registration_id
  INNER JOIN events e ON e.id = ci.event_id
  INNER JOIN users att ON att.id = r.user_id
  INNER JOIN ticket_types tt ON tt.id = r.ticket_type_id
  INNER JOIN users staff ON staff.id = ci.checked_in_by
`;

const checkInRepo = {
  async create({ registrationId, eventId, checkedInBy, notes = '' }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `INSERT INTO check_ins (registration_id, event_id, checked_in_by, notes)
       VALUES (?, ?, ?, ?)`,
      [registrationId, eventId, checkedInBy, notes]
    );
    return this.findById(result.lastID);
  },

  async findAll({ eventId = null, organiserId = null } = {}) {
    const db = getSQLiteDb();
    const conditions = [];
    const params = [];

    if (eventId) {
      conditions.push('ci.event_id = ?');
      params.push(eventId);
    }
    if (organiserId) {
      conditions.push('EXISTS (SELECT 1 FROM clubs c WHERE c.id = (SELECT club_id FROM events WHERE id = ci.event_id) AND c.organiser_id = ?)');
      params.push(organiserId);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await db.all(
      `${BASE_CHECKIN_SELECT} ${whereClause} ORDER BY ci.checked_in_at DESC, ci.id DESC`,
      params
    );
    return rows.map(mapCheckIn);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(`${BASE_CHECKIN_SELECT} WHERE ci.id = ?`, [id]);
    return mapCheckIn(row);
  },

  async findByRegistrationId(registrationId) {
    const db = getSQLiteDb();
    const row = await db.get(`${BASE_CHECKIN_SELECT} WHERE ci.registration_id = ?`, [registrationId]);
    return mapCheckIn(row);
  },

  async update(id, { notes }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE check_ins SET notes = ? WHERE id = ?`,
      [notes ?? '', id]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const db = getSQLiteDb();
    const result = await db.run(`DELETE FROM check_ins WHERE id = ?`, [id]);
    return result.changes > 0;
  },

  async getEventStats(eventId) {
    const db = getSQLiteDb();
    const row = await db.get(
      `SELECT e.id AS event_id,
              e.title AS event_title,
              COUNT(DISTINCT CASE WHEN r.status = 'confirmed' THEN r.id END) AS total_confirmed,
              COUNT(DISTINCT ci.id) AS total_checked_in
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       LEFT JOIN check_ins ci ON ci.registration_id = r.id
       WHERE e.id = ?
       GROUP BY e.id`,
      [eventId]
    );
    if (!row) return null;
    const totalConfirmed = Number(row.total_confirmed || 0);
    const totalCheckedIn = Number(row.total_checked_in || 0);
    return {
      eventId: String(row.event_id),
      eventTitle: row.event_title,
      totalConfirmed,
      totalCheckedIn,
      pendingCheckIn: Math.max(0, totalConfirmed - totalCheckedIn),
      checkInRate: totalConfirmed > 0 ? Number(((totalCheckedIn / totalConfirmed) * 100).toFixed(1)) : 0,
    };
  },

  async countAll() {
    const db = getSQLiteDb();
    const row = await db.get(`SELECT COUNT(*) AS total FROM check_ins`);
    return row ? row.total : 0;
  },
};

module.exports = checkInRepo;
