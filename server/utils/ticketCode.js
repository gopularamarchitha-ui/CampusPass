const crypto = require('crypto');

/**
 * Generate a collision-resistant, human-readable ticket code (e.g., EVT-42-9F3A7B1C).
 */
function generateTicketCode(eventId) {
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  const shortEvent = String(eventId).slice(-4).toUpperCase();
  return `TKT-${shortEvent}-${randomPart}`;
}

module.exports = { generateTicketCode };
