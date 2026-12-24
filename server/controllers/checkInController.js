/**
 * Module Owner: Gopularam Architha (Controllers & Business Logic)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');
const { parseAndVerifyTicketInput } = require('../utils/ticketQr');

async function verifyCheckInAuthority(repos, eventId, user) {
  const event = await repos.events.findById(eventId);
  if (!event) {
    throw new AppError('Event not found.', 404);
  }
  const isAuthorised =
    user.role === 'admin' ||
    (user.role === 'organiser' &&
      (String(event.createdBy) === String(user.id) ||
        String(event.clubOrganiserId) === String(user.id)));
  if (!isAuthorised) {
    throw new AppError('You are not authorised to manage check-ins for this event.', 403);
  }
  return event;
}

async function getCheckIns(req, res, next) {
  try {
    const repos = getRepos();
    const filter = {};
    if (req.query.eventId) {
      filter.eventId = req.query.eventId;
    }
    if (req.user.role === 'organiser') {
      filter.organiserId = req.user.id;
    }
    const checkIns = await repos.checkIns.findAll(filter);
    return sendSuccess(res, 200, 'Check-ins fetched successfully.', { checkIns });
  } catch (err) {
    return next(err);
  }
}

async function getCheckInById(req, res, next) {
  try {
    const repos = getRepos();
    const checkIn = await repos.checkIns.findById(req.params.id);
    if (!checkIn) {
      return next(new AppError('Check-in record not found.', 404));
    }
    await verifyCheckInAuthority(repos, checkIn.eventId, req.user);
    return sendSuccess(res, 200, 'Check-in record fetched.', { checkIn });
  } catch (err) {
    return next(err);
  }
}

async function getEventCheckInStats(req, res, next) {
  try {
    const repos = getRepos();
    await verifyCheckInAuthority(repos, req.params.eventId, req.user);
    const stats = await repos.checkIns.getEventStats(req.params.eventId);
    if (!stats) {
      return next(new AppError('Event not found.', 404));
    }
    return sendSuccess(res, 200, 'Check-in statistics fetched.', { stats });
  } catch (err) {
    return next(err);
  }
}

async function createCheckIn(req, res, next) {
  try {
    const { eventId, ticketCode, notes } = req.body;
    const repos = getRepos();

    await verifyCheckInAuthority(repos, eventId, req.user);

    const parsed = parseAndVerifyTicketInput(ticketCode);
    if (!parsed.valid) {
      return next(new AppError(parsed.reason, 400));
    }

    const registration = await repos.registrations.findByTicketCode(parsed.ticketCode);
    if (!registration) {
      return next(new AppError('Invalid ticket code. No registration matches this ticket.', 404));
    }

    if (String(registration.eventId) !== String(eventId)) {
      return next(
        new AppError(
          `Ticket code belongs to '${registration.eventTitle}', not the selected event.`,
          400
        )
      );
    }

    if (registration.status !== 'confirmed') {
      return next(new AppError(`Cannot check in: registration status is '${registration.status}'.`, 400));
    }

    const existingCheckIn = await repos.checkIns.findByRegistrationId(registration.id);
    if (existingCheckIn) {
      return next(
        new AppError(
          `Attendee ${registration.attendeeName} is already checked in at ${existingCheckIn.checkedInAt}.`,
          409
        )
      );
    }

    const checkIn = await repos.checkIns.create({
      registrationId: registration.id,
      eventId: registration.eventId,
      checkedInBy: req.user.id,
      notes: notes || '',
    });

    return sendSuccess(res, 201, 'Attendee checked in successfully.', { checkIn });
  } catch (err) {
    return next(err);
  }
}

async function updateCheckIn(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.checkIns.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Check-in record not found.', 404));
    }
    await verifyCheckInAuthority(repos, existing.eventId, req.user);

    const updated = await repos.checkIns.update(req.params.id, { notes: req.body.notes });
    return sendSuccess(res, 200, 'Check-in record updated.', { checkIn: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteCheckIn(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.checkIns.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Check-in record not found.', 404));
    }
    await verifyCheckInAuthority(repos, existing.eventId, req.user);

    await repos.checkIns.remove(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getCheckIns,
  getCheckInById,
  getEventCheckInStats,
  createCheckIn,
  updateCheckIn,
  deleteCheckIn,
};
