/**
 * Module Owner: Gopularam Architha (Controllers & Business Logic)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');
const { savePosterToDisk, deletePosterFromDisk } = require('../middleware/uploadMiddleware');

async function getPublicEvents(req, res, next) {
  try {
    const repos = getRepos();
    const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 6));
    const events = await repos.events.findPublicUpcoming(limit);
    return sendSuccess(res, 200, 'Public upcoming events fetched.', { events });
  } catch (err) {
    return next(err);
  }
}

async function getEventById(req, res, next) {
  try {
    const repos = getRepos();
    const event = await repos.events.findById(req.params.id);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    if (event.status !== 'published') {
      const isOwner =
        req.user &&
        (req.user.role === 'admin' ||
          String(event.createdBy) === String(req.user.id) ||
          String(event.clubOrganiserId) === String(req.user.id));
      if (!isOwner) {
        return next(new AppError('You do not have permission to view this unpublished event.', 403));
      }
    }

    const ticketTypes = await repos.ticketTypes.findAll({ eventId: event.id });
    return sendSuccess(res, 200, 'Event details fetched.', { event: { ...event, ticketTypes } });
  } catch (err) {
    return next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const { clubId, title, description, category, venue, eventDate, registrationDeadline, status } = req.body;
    const repos = getRepos();

    const club = await repos.clubs.findById(clubId);
    if (!club) {
      return next(new AppError('Selected club does not exist.', 404));
    }
    if (req.user.role !== 'admin' && String(club.organiserId) !== String(req.user.id)) {
      return next(new AppError('You can only create events for clubs you manage.', 403));
    }

    const event = await repos.events.create({
      clubId: club.id,
      createdBy: req.user.id,
      title,
      description: description ?? '',
      category,
      venue,
      eventDate,
      registrationDeadline,
      status: status || 'draft',
    });

    return sendSuccess(res, 201, 'Event created successfully.', { event });
  } catch (err) {
    return next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.events.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Event not found.', 404));
    }

    const isOwner =
      req.user.role === 'admin' ||
      String(existing.createdBy) === String(req.user.id) ||
      String(existing.clubOrganiserId) === String(req.user.id);
    if (!isOwner) {
      return next(new AppError('You do not have permission to update this event.', 403));
    }

    const nextEventDate = req.body.eventDate || existing.eventDate;
    const nextDeadline = req.body.registrationDeadline || existing.registrationDeadline;
    if (new Date(nextDeadline).getTime() > new Date(nextEventDate).getTime()) {
      return next(new AppError('registrationDeadline cannot be after eventDate.', 400));
    }

    if (req.body.clubId && String(req.body.clubId) !== String(existing.clubId)) {
      const targetClub = await repos.clubs.findById(req.body.clubId);
      if (!targetClub) {
        return next(new AppError('Target club does not exist.', 404));
      }
      if (req.user.role !== 'admin' && String(targetClub.organiserId) !== String(req.user.id)) {
        return next(new AppError('You cannot move an event to a club you do not manage.', 403));
      }
    }

    const updated = await repos.events.update(req.params.id, req.body);
    return sendSuccess(res, 200, 'Event updated successfully.', { event: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.events.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Event not found.', 404));
    }

    const isOwner =
      req.user.role === 'admin' ||
      String(existing.createdBy) === String(req.user.id) ||
      String(existing.clubOrganiserId) === String(req.user.id);
    if (!isOwner) {
      return next(new AppError('You do not have permission to delete this event.', 403));
    }

    await repos.events.remove(req.params.id);
    if (existing.posterPath) {
      await deletePosterFromDisk(existing.posterPath);
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function uploadEventPoster(req, res, next) {
  let savedPath = null;
  try {
    const repos = getRepos();
    const existing = await repos.events.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Event not found.', 404));
    }

    const isOwner =
      req.user.role === 'admin' ||
      String(existing.createdBy) === String(req.user.id) ||
      String(existing.clubOrganiserId) === String(req.user.id);
    if (!isOwner) {
      return next(new AppError('You do not have permission to upload a poster for this event.', 403));
    }

    if (!req.file) {
      return next(new AppError('Poster image file is required under field name "poster".', 400));
    }

    savedPath = await savePosterToDisk(req.file, existing.id);
    const updated = await repos.events.update(existing.id, { posterPath: savedPath });

    if (existing.posterPath && existing.posterPath !== savedPath) {
      await deletePosterFromDisk(existing.posterPath);
    }

    return sendSuccess(res, 200, 'Event poster uploaded successfully.', {
      posterPath: savedPath,
      event: updated,
    });
  } catch (err) {
    if (savedPath) {
      await deletePosterFromDisk(savedPath).catch(() => {});
    }
    return next(err);
  }
}

module.exports = {
  getPublicEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  uploadEventPoster,
};
