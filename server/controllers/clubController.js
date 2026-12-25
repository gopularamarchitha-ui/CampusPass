/**
 * Module Owner: Gopularam Architha (Controllers & Business Logic)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

async function getClubs(req, res, next) {
  try {
    const repos = getRepos();
    const filter = {};
    if (req.query.mine === 'true' && req.user) {
      filter.organiserId = req.user.id;
    }
    const clubs = await repos.clubs.findAll(filter);
    return sendSuccess(res, 200, 'Clubs fetched successfully.', { clubs });
  } catch (err) {
    return next(err);
  }
}

async function getClubById(req, res, next) {
  try {
    const repos = getRepos();
    const club = await repos.clubs.findById(req.params.id);
    if (!club) {
      return next(new AppError('Club not found.', 404));
    }
    return sendSuccess(res, 200, 'Club fetched successfully.', { club });
  } catch (err) {
    return next(err);
  }
}

async function createClub(req, res, next) {
  try {
    const { name, description, category, organiserId } = req.body;
    const repos = getRepos();

    let assignedOrganiserId = req.user.id;
    if (req.user.role === 'admin' && organiserId) {
      const targetUser = await repos.users.findById(organiserId);
      if (!targetUser) {
        return next(new AppError('Assigned organiser user does not exist.', 404));
      }
      if (!['admin', 'organiser'].includes(targetUser.role)) {
        return next(new AppError('Assigned club owner must have organiser or admin role.', 400));
      }
      assignedOrganiserId = targetUser.id;
    }

    const club = await repos.clubs.create({
      name,
      description,
      category,
      organiserId: assignedOrganiserId,
    });
    return sendSuccess(res, 201, 'Club created successfully.', { club });
  } catch (err) {
    return next(err);
  }
}

async function updateClub(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.clubs.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Club not found.', 404));
    }
    if (req.user.role !== 'admin' && String(existing.organiserId) !== String(req.user.id)) {
      return next(new AppError('You do not have permission to update this club.', 403));
    }

    const { name, description, category, organiserId } = req.body;
    let nextOrganiserId = undefined;
    if (req.user.role === 'admin' && organiserId) {
      const targetUser = await repos.users.findById(organiserId);
      if (!targetUser) {
        return next(new AppError('Assigned organiser user does not exist.', 404));
      }
      nextOrganiserId = targetUser.id;
    }

    const club = await repos.clubs.update(req.params.id, {
      name,
      description,
      category,
      organiserId: nextOrganiserId,
    });
    return sendSuccess(res, 200, 'Club updated successfully.', { club });
  } catch (err) {
    return next(err);
  }
}

async function deleteClub(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.clubs.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Club not found.', 404));
    }
    if (req.user.role !== 'admin' && String(existing.organiserId) !== String(req.user.id)) {
      return next(new AppError('You do not have permission to delete this club.', 403));
    }
    await repos.clubs.remove(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = { getClubs, getClubById, createClub, updateClub, deleteClub };
