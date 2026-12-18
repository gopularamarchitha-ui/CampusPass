/**
 * Module Owner: Jayavarapu Navya Sree (Event Query API, CSV Export & Integration)
 */
const AppError = require('../utils/AppError');
const { getRepos } = require('../services/repoFactory');
const { streamAttendeesToCsv } = require('../streams/attendeeCsvStream');
const { logError } = require('../utils/logger');

async function exportEventAttendeesCsv(req, res, next) {
  try {
    const { eventId } = req.params;
    const repos = getRepos();

    const event = await repos.events.findById(eventId);
    if (!event) {
      return next(new AppError('Event not found.', 404));
    }

    const isAuthorised =
      req.user.role === 'admin' ||
      (req.user.role === 'organiser' &&
        (String(event.createdBy) === String(req.user.id) ||
          String(event.clubOrganiserId) === String(req.user.id)));
    if (!isAuthorised) {
      return next(new AppError('You do not have permission to export attendees for this event.', 403));
    }

    const safeSlug = event.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'event';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeSlug}-attendees.csv"`);

    await streamAttendeesToCsv(
      (limit, offset) => repos.registrations.fetchAttendeesBatch(eventId, limit, offset),
      res,
      50
    );
  } catch (err) {
    if (res.headersSent) {
      await logError(err, req);
      res.destroy(err);
      return;
    }
    return next(err);
  }
}

module.exports = { exportEventAttendeesCsv };
