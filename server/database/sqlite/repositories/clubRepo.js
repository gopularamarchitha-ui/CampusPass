/**
 * Module Owner: Gongupally Spandana (Clubs & Events)
 * SQLite repository for clubs with SQL JOINs and parameterized queries.
 */
const { getSQLiteDb } = require('../connection');

function mapClub(row) {
  if (!row) return null;
  return {
    id: String(row.id),
    name: row.name,
    description: row.description,
    category: row.category,
    organiserId: String(row.organiser_id),
    organiserName: row.organiser_name || null,
    organiserEmail: row.organiser_email || null,
    eventCount: Number(row.event_count || 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const clubRepo = {
  async create({ name, description, category, organiserId }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `INSERT INTO clubs (name, description, category, organiser_id)
       VALUES (?, ?, ?, ?)`,
      [name, description, category, organiserId]
    );
    return this.findById(result.lastID);
  },

  async findAll({ organiserId = null } = {}) {
    const db = getSQLiteDb();
    const params = [];
    let whereClause = '';
    if (organiserId) {
      whereClause = 'WHERE c.organiser_id = ?';
      params.push(organiserId);
    }

    const rows = await db.all(
      `SELECT c.*, u.name AS organiser_name, u.email AS organiser_email,
              COUNT(e.id) AS event_count
       FROM clubs c
       INNER JOIN users u ON u.id = c.organiser_id
       LEFT JOIN events e ON e.club_id = c.id
       ${whereClause}
       GROUP BY c.id
       ORDER BY c.created_at DESC, c.id DESC`,
      params
    );
    return rows.map(mapClub);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(
      `SELECT c.*, u.name AS organiser_name, u.email AS organiser_email,
              COUNT(e.id) AS event_count
       FROM clubs c
       INNER JOIN users u ON u.id = c.organiser_id
       LEFT JOIN events e ON e.club_id = c.id
       WHERE c.id = ?
       GROUP BY c.id`,
      [id]
    );
    return mapClub(row);
  },

  async update(id, { name, description, category, organiserId }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE clubs
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           category = COALESCE(?, category),
           organiser_id = COALESCE(?, organiser_id),
           updated_at = datetime('now')
       WHERE id = ?`,
      [name ?? null, description ?? null, category ?? null, organiserId ?? null, id]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async remove(id) {
    const db = getSQLiteDb();
    const result = await db.run(`DELETE FROM clubs WHERE id = ?`, [id]);
    return result.changes > 0;
  },

  async countAll() {
    const db = getSQLiteDb();
    const row = await db.get(`SELECT COUNT(*) AS total FROM clubs`);
    return row ? row.total : 0;
  },
};

module.exports = clubRepo;
