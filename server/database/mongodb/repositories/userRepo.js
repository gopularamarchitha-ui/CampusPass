/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 * MongoDB Mongoose repository for users.
 */
const mongoose = require('mongoose');
const User = require('../../../models/User');
const AppError = require('../../../utils/AppError');

function assertValidId(id, label = 'user') {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label} identifier format.`, 400);
  }
}

function mapUser(doc, includePassword = false) {
  if (!doc) return null;
  const user = {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    role: doc.role,
    studentId: doc.studentId || null,
    department: doc.department || null,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
  if (includePassword) {
    user.passwordHash = doc.passwordHash;
  }
  return user;
}

const userRepo = {
  async create({ name, email, passwordHash, role = 'attendee', studentId = null, department = null }) {
    const doc = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role,
      studentId,
      department,
    });
    return mapUser(doc);
  },

  async findById(id) {
    assertValidId(id, 'user');
    const doc = await User.findById(id).lean();
    return mapUser(doc);
  },

  async findByEmailWithPassword(email) {
    const doc = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash').lean();
    return mapUser(doc, true);
  },

  async findAll() {
    const docs = await User.find().sort({ createdAt: -1 }).lean();
    return docs.map((d) => mapUser(d));
  },

  async updateRole(id, role) {
    assertValidId(id, 'user');
    const doc = await User.findByIdAndUpdate(id, { role }, { new: true, runValidators: true }).lean();
    return mapUser(doc);
  },

  async updateProfile(id, { name, studentId, department }) {
    assertValidId(id, 'user');
    const update = {};
    if (name !== undefined) update.name = name;
    if (studentId !== undefined) update.studentId = studentId;
    if (department !== undefined) update.department = department;
    const doc = await User.findByIdAndUpdate(id, update, { new: true, runValidators: true }).lean();
    return mapUser(doc);
  },

  async countAll() {
    return User.countDocuments();
  },
};

module.exports = userRepo;
