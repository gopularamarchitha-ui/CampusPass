/**
 * Module Owner: Gopularam Architha (Ticket Types & Registrations)
 */
const AppError = require('../utils/AppError');
const { sendSuccess } = require('../utils/response');
const { getRepos } = require('../services/repoFactory');

async function verifyEventOwnership(repos, eventId, user) {
  const event = await repos.events.findById(eventId);
  if (!event) {
    throw new AppError('Event not found.', 404);
  }
  const isOwner =
    user.role === 'admin' ||
    String(event.createdBy) === String(user.id) ||
    String(event.clubOrganiserId) === String(user.id);
  if (!isOwner) {
    throw new AppError('You do not have permission to manage ticket types for this event.', 403);
  }
  return event;
}

async function getTicketTypes(req, res, next) {
  try {
    const repos = getRepos();
    const ticketTypes = await repos.ticketTypes.findAll({
      eventId: req.query.eventId || null,
    });
    return sendSuccess(res, 200, 'Ticket types fetched successfully.', { ticketTypes });
  } catch (err) {
    return next(err);
  }
}

async function getTicketTypeById(req, res, next) {
  try {
    const repos = getRepos();
    const ticketType = await repos.ticketTypes.findById(req.params.id);
    if (!ticketType) {
      return next(new AppError('Ticket type not found.', 404));
    }
    return sendSuccess(res, 200, 'Ticket type fetched successfully.', { ticketType });
  } catch (err) {
    return next(err);
  }
}

async function createTicketType(req, res, next) {
  try {
    const { eventId, name, description, price, quantity } = req.body;
    const repos = getRepos();
    await verifyEventOwnership(repos, eventId, req.user);

    const ticketType = await repos.ticketTypes.create({
      eventId,
      name,
      description: description || '',
      price: Number(price),
      quantity: Number(quantity),
    });
    return sendSuccess(res, 201, 'Ticket type created successfully.', { ticketType });
  } catch (err) {
    return next(err);
  }
}

async function updateTicketType(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.ticketTypes.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Ticket type not found.', 404));
    }
    await verifyEventOwnership(repos, existing.eventId, req.user);

    if (req.body.quantity !== undefined && Number(req.body.quantity) < existing.soldCount) {
      return next(
        new AppError(
          `Cannot set quantity below already confirmed tickets (${existing.soldCount}).`,
          400
        )
      );
    }

    const updated = await repos.ticketTypes.update(req.params.id, {
      name: req.body.name,
      description: req.body.description,
      price: req.body.price !== undefined ? Number(req.body.price) : undefined,
      quantity: req.body.quantity !== undefined ? Number(req.body.quantity) : undefined,
    });
    return sendSuccess(res, 200, 'Ticket type updated successfully.', { ticketType: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteTicketType(req, res, next) {
  try {
    const repos = getRepos();
    const existing = await repos.ticketTypes.findById(req.params.id);
    if (!existing) {
      return next(new AppError('Ticket type not found.', 404));
    }
    await verifyEventOwnership(repos, existing.eventId, req.user);

    if (existing.soldCount > 0) {
      return next(
        new AppError('Cannot delete a ticket type that already has confirmed registrations.', 409)
      );
    }

    await repos.ticketTypes.remove(req.params.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTicketTypes,
  getTicketTypeById,
  createTicketType,
  updateTicketType,
  deleteTicketType,
};
