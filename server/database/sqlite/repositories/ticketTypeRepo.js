/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 * SQLite repository for ticket types with real-time sold count calculations.
 */
const { getSQLiteDb } = require('../connection');

function mapTicketType(row) {
  if (!row) return null;
  const quantity = Number(row.quantity);
  const soldCount = Number(row.sold_count || 0);
  return {
    id: String(row.id),
    eventId: String(row.event_id),
    eventTitle: row.event_title || null,
    name: row.name,
    description: row.description || '',
    price: Number(row.price),
    quantity,
    soldCount,
    availableSeats: Math.max(0, quantity - soldCount),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const ticketTypeRepo = {
  async create({ eventId, name, description = '', price = 0, quantity }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `INSERT INTO ticket_types (event_id, name, description, price, quantity)
       VALUES (?, ?, ?, ?, ?)`,
      [eventId, name, description, price, quantity]
    );
    return this.findById(result.lastID);
  },

  async findAll({ eventId = null } = {}) {
    const db = getSQLiteDb();
    const params = [];
    const whereClause = eventId ? 'WHERE tt.event_id = ?' : '';
    if (eventId) params.push(eventId);

    const rows = await db.all(
      `SELECT tt.*,
              e.title AS event_title,
              COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END) AS sold_count
       FROM ticket_types tt
       INNER JOIN events e ON e.id = tt.event_id
       LEFT JOIN registrations r ON r.ticket_type_id = tt.id
       ${whereClause}
       GROUP BY tt.id
       ORDER BY tt.price ASC, tt.id ASC`,
      params
    );
    return rows.map(mapTicketType);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(
      `SELECT tt.*,
              e.title AS event_title,
              COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END) AS sold_count
       FROM ticket_types tt
       INNER JOIN events e ON e.id = tt.event_id
       LEFT JOIN registrations r ON r.ticket_type_id = tt.id
       WHERE tt.id = ?
       GROUP BY tt.id`,
      [id]
    );
    return mapTicketType(row);
  },

  async update(id, { name, description, price, quantity }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE ticket_types
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           price = COALESCE(?, price),
           quantity = COALESCE(?, quantity),
           updated_at = datetime('now')
       WHERE id = ?`,
      [name ?? null, description ?? null, price ?? null, quantity ?? null, id]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const db = getSQLiteDb();
    const result = await db.run(`DELETE FROM ticket_types WHERE id = ?`, [id]);
    return result.changes > 0;
  },
};

module.exports = ticketTypeRepo;
