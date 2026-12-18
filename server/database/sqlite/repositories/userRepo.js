/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 * SQLite repository for users using parameterized SQL queries.
 */
const { getSQLiteDb } = require('../connection');

function mapUser(row, includePassword = false) {
  if (!row) return null;
  const user = {
    id: String(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    studentId: row.student_id || null,
    department: row.department || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
  if (includePassword) {
    user.passwordHash = row.password_hash;
  }
  return user;
}

const userRepo = {
  async create({ name, email, passwordHash, role = 'attendee', studentId = null, department = null }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `INSERT INTO users (name, email, password_hash, role, student_id, department)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name, email.toLowerCase(), passwordHash, role, studentId, department]
    );
    return this.findById(result.lastID);
  },

  async findById(id) {
    const db = getSQLiteDb();
    const row = await db.get(
      `SELECT id, name, email, role, student_id, department, created_at, updated_at
       FROM users WHERE id = ?`,
      [id]
    );
    return mapUser(row);
  },

  async findByEmailWithPassword(email) {
    const db = getSQLiteDb();
    const row = await db.get(
      `SELECT id, name, email, password_hash, role, student_id, department, created_at, updated_at
       FROM users WHERE LOWER(email) = LOWER(?)`,
      [email]
    );
    return mapUser(row, true);
  },

  async findAll() {
    const db = getSQLiteDb();
    const rows = await db.all(
      `SELECT id, name, email, role, student_id, department, created_at, updated_at
       FROM users ORDER BY created_at DESC, id DESC`
    );
    return rows.map((r) => mapUser(r));
  },

  async updateRole(id, role) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?`,
      [role, id]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async updateProfile(id, { name, studentId, department }) {
    const db = getSQLiteDb();
    const result = await db.run(
      `UPDATE users
       SET name = COALESCE(?, name),
           student_id = COALESCE(?, student_id),
           department = COALESCE(?, department),
           updated_at = datetime('now')
       WHERE id = ?`,
      [name ?? null, studentId ?? null, department ?? null, id]
    );
    if (result.changes === 0) return null;
    return this.findById(id);
  },

  async countAll() {
    const db = getSQLiteDb();
    const row = await db.get(`SELECT COUNT(*) AS total FROM users`);
    return row ? row.total : 0;
  },
};

module.exports = userRepo;
