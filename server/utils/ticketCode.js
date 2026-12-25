const crypto = require('crypto');

/**
 * Generate a short, collision-resistant, human-readable ticket code (e.g., TKT-9F3A7B).
 */
function generateTicketCode() {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TKT-${randomPart}`;
}

module.exports = { generateTicketCode };
