/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

async function getAllUsers(req, res, next) {
  try {
    const repos = getRepos();
    const users = await repos.users.findAll();
    return sendSuccess(res, 200, 'Users fetched successfully.', { users });
  } catch (err) {
    return next(err);
  }
}

async function getUserById(req, res, next) {
  try {
    const repos = getRepos();
    if (req.user.role !== 'admin' && String(req.user.id) !== String(req.params.id)) {
      return next(new AppError('You are not permitted to view another user profile.', 403));
    }
    const user = await repos.users.findById(req.params.id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }
    return sendSuccess(res, 200, 'User fetched successfully.', { user });
  } catch (err) {
    return next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    const repos = getRepos();
    const target = await repos.users.findById(req.params.id);
    if (!target) {
      return next(new AppError('User not found.', 404));
    }
    if (String(target.id) === String(req.user.id) && role !== 'admin') {
      return next(new AppError('Administrators cannot demote their own account.', 400));
    }
    const updated = await repos.users.updateRole(req.params.id, role);
    return sendSuccess(res, 200, 'User role updated successfully.', { user: updated });
  } catch (err) {
    return next(err);
  }
}

async function getSystemStats(req, res, next) {
  try {
    const repos = getRepos();
    const [totalUsers, totalClubs, totalEvents, totalRegistrations, totalCheckIns] = await Promise.all([
      repos.users.countAll(),
      repos.clubs.countAll(),
      repos.events.countAll(),
      repos.registrations.countAll(),
      repos.checkIns.countAll(),
    ]);
    return sendSuccess(res, 200, 'System statistics fetched.', {
      stats: {
        totalUsers,
        totalClubs,
        totalEvents,
        totalRegistrations,
        totalCheckIns,
      },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAllUsers, getUserById, updateUserRole, getSystemStats };
