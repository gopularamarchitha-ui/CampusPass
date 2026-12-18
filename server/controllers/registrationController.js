/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

async function getRegistrations(req, res, next) {
  try {
    const repos = getRepos();
    const filter = {};

    if (req.user.role === 'attendee') {
      filter.userId = req.user.id;
      if (req.query.eventId) filter.eventId = req.query.eventId;
    } else if (req.user.role === 'organiser') {
      if (req.query.mine === 'true') {
        filter.userId = req.user.id;
      } else {
        filter.organiserId = req.user.id;
        if (req.query.eventId) filter.eventId = req.query.eventId;
      }
    } else if (req.user.role === 'admin') {
      if (req.query.eventId) filter.eventId = req.query.eventId;
      if (req.query.userId) filter.userId = req.query.userId;
    }

    const registrations = await repos.registrations.findAll(filter);
    return sendSuccess(res, 200, 'Registrations fetched successfully.', { registrations });
  } catch (err) {
    return next(err);
  }
}

async function getRegistrationById(req, res, next) {
  try {
    const repos = getRepos();
    const registration = await repos.registrations.findById(req.params.id);
    if (!registration) {
      return next(new AppError('Registration not found.', 404));
    }

    if (req.user.role === 'attendee' && String(registration.userId) !== String(req.user.id)) {
      return next(new AppError('You are not permitted to view another attendee registration.', 403));
    }

    if (req.user.role === 'organiser' && String(registration.userId) !== String(req.user.id)) {
      const event = await repos.events.findById(registration.eventId);
      const isOrganiserOwner =
        event &&
        (String(event.createdBy) === String(req.user.id) ||
          String(event.clubOrganiserId) === String(req.user.id));
      if (!isOrganiserOwner) {
        return next(new AppError('You are not permitted to view registrations for this event.', 403));
      }
    }

    return sendSuccess(res, 200, 'Registration fetched successfully.', { registration });
  } catch (err) {
    return next(err);
  }
}

async function createRegistration(req, res, next) {
  try {
    const { eventId, ticketTypeId } = req.body;
    const repos = getRepos();

    const registration = await repos.registrations.createAtomic({
      eventId,
      ticketTypeId,
      userId: req.user.id,
    });

    return sendSuccess(res, 201, 'Event registration confirmed.', { registration });
  } catch (err) {
    return next(err);
  }
}

async function updateRegistration(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.registrations.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Registration not found.', 404));
    }

    if (req.user.role === 'attendee') {
      if (String(existing.userId) !== String(req.user.id)) {
        return next(new AppError('You cannot modify another attendee registration.', 403));
      }
      if (req.body.ticketTypeId) {
        return next(new AppError('Attendees can only cancel their registration.', 403));
      }
    } else if (req.user.role === 'organiser') {
      const event = await repos.events.findById(existing.eventId);
      const isOwner =
        event &&
        (String(event.createdBy) === String(req.user.id) ||
          String(event.clubOrganiserId) === String(req.user.id));
      if (!isOwner && String(existing.userId) !== String(req.user.id)) {
        return next(new AppError('You do not have permission to update this registration.', 403));
      }
    }

    if (req.body.status === 'cancelled' && existing.checkedIn) {
      return next(new AppError('Cannot cancel a registration that is already checked in.', 409));
    }

    const updated = await repos.registrations.update(req.params.id, {
      status: req.body.status,
      ticketTypeId: req.body.ticketTypeId,
    });
    return sendSuccess(res, 200, 'Registration updated successfully.', { registration: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteRegistration(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.registrations.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Registration not found.', 404));
    }

    if (req.user.role === 'attendee' && String(existing.userId) !== String(req.user.id)) {
      return next(new AppError('You cannot delete another attendee registration.', 403));
    }

    if (req.user.role === 'organiser') {
      const event = await repos.events.findById(existing.eventId);
      const isOwner =
        event &&
        (String(event.createdBy) === String(req.user.id) ||
          String(event.clubOrganiserId) === String(req.user.id));
      if (!isOwner && String(existing.userId) !== String(req.user.id)) {
        return next(new AppError('You do not have permission to delete this registration.', 403));
      }
    }

    await repos.registrations.remove(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRegistrations,
  getRegistrationById,
  createRegistration,
  updateRegistration,
  deleteRegistration,
};
