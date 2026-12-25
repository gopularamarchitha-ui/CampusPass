/**
 * Module Owner: Gopularam Architha (Controllers & Business Logic)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');
const { buildQrPayload, generateQrDataUrl } = require('../utils/ticketQr');
const { generateTicketPdfBuffer } = require('../utils/ticketPdf');
const { sendTicketEmail } = require('../utils/emailService');

async function assertCanAccessRegistration(repos, registration, user) {
  if (user.role === 'attendee' && String(registration.userId) !== String(user.id)) {
    throw new AppError('You are not permitted to access another attendee registration.', 403);
  }

  if (user.role === 'organiser' && String(registration.userId) !== String(user.id)) {
    const event = await repos.events.findById(registration.eventId);
    const isOrganiserOwner =
      event &&
      (String(event.createdBy) === String(user.id) ||
        String(event.clubOrganiserId) === String(user.id));
    if (!isOrganiserOwner) {
      throw new AppError('You are not permitted to access registrations for this event.', 403);
    }
  }
}

async function enrichWithQr(registration) {
  const qrPayload = buildQrPayload(registration.ticketCode);
  const qrDataUrl = await generateQrDataUrl(registration.ticketCode);
  return { ...registration, qrPayload, qrDataUrl };
}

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

    const rawList = await repos.registrations.findAll(filter);
    const registrations = await Promise.all(rawList.map(enrichWithQr));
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

    await assertCanAccessRegistration(repos, registration, req.user);
    const enriched = await enrichWithQr(registration);
    return sendSuccess(res, 200, 'Registration fetched successfully.', { registration: enriched });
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

    const enriched = await enrichWithQr(registration);

    let emailStatus;
    try {
      const pdfBuffer = await generateTicketPdfBuffer(registration);
      emailStatus = await sendTicketEmail(registration, pdfBuffer, { throwOnError: false, req });
    } catch (pdfOrMailErr) {
      emailStatus = {
        sent: false,
        mode: 'failed',
        error: pdfOrMailErr.message,
        message: 'Ticket booked, but email delivery failed. You can download your PDF or resend the email.',
      };
    }

    return sendSuccess(res, 201, 'Event registration confirmed.', {
      registration: enriched,
      emailStatus,
    });
  } catch (err) {
    return next(err);
  }
}

async function downloadTicketPdf(req, res, next) {
  try {
    const repos = getRepos();
    const registration = await repos.registrations.findById(req.params.id);
    if (!registration) {
      return next(new AppError('Registration not found.', 404));
    }

    await assertCanAccessRegistration(repos, registration, req.user);
    const pdfBuffer = await generateTicketPdfBuffer(registration);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CampusPass-${registration.ticketCode}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  } catch (err) {
    return next(err);
  }
}

async function resendTicketEmail(req, res, next) {
  try {
    const repos = getRepos();
    const registration = await repos.registrations.findById(req.params.id);
    if (!registration) {
      return next(new AppError('Registration not found.', 404));
    }

    await assertCanAccessRegistration(repos, registration, req.user);

    if (registration.status !== 'confirmed') {
      return next(new AppError('Only confirmed registrations can be emailed as tickets.', 400));
    }

    const pdfBuffer = await generateTicketPdfBuffer(registration);
    const emailStatus = await sendTicketEmail(registration, pdfBuffer, { throwOnError: false, req });

    if (!emailStatus.sent) {
      return next(
        new AppError(
          `Email delivery failed: ${emailStatus.error || 'SMTP unavailable'}. Your ticket booking is intact—you can download the PDF or try Resend Email again.`,
          502
        )
      );
    }

    const resendMessage =
      emailStatus.mode === 'smtp' || emailStatus.mode === 'brevo'
        ? `Ticket email sent successfully to ${registration.attendeeEmail}.`
        : emailStatus.message;

    return sendSuccess(res, 200, resendMessage, { emailStatus });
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
  downloadTicketPdf,
  resendTicketEmail,
  updateRegistration,
  deleteRegistration,
};
