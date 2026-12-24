/**
 * Module Owner: Gopularam Architha (Controllers & Business Logic)
 * Generates and verifies HMAC-signed QR ticket payloads and QR code images.
 */
const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');

function signTicketCode(ticketCode) {
  const normalized = String(ticketCode || '').trim().toUpperCase();
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(normalized)
    .digest('hex')
    .slice(0, 12)
    .toUpperCase();
}

function buildQrPayload(ticketCode) {
  const normalized = String(ticketCode || '').trim().toUpperCase();
  return `CP1:${normalized}:${signTicketCode(normalized)}`;
}

/**
 * Accepts either a plain Ticket ID (TKT-...) or a signed QR payload (CP1:TKT-...:SIG).
 * Returns { valid: true, ticketCode } or { valid: false, reason }.
 */
function parseAndVerifyTicketInput(rawInput) {
  const cleaned = String(rawInput || '').trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, reason: 'Ticket code is required.' };
  }

  if (cleaned.startsWith('CP1:')) {
    const parts = cleaned.split(':');
    if (parts.length !== 3 || !parts[1] || !parts[2]) {
      return { valid: false, reason: 'Malformed QR ticket payload.' };
    }
    const expectedSig = signTicketCode(parts[1]);
    if (parts[2] !== expectedSig) {
      return { valid: false, reason: 'Invalid or tampered QR ticket signature.' };
    }
    return { valid: true, ticketCode: parts[1] };
  }

  return { valid: true, ticketCode: cleaned };
}

async function generateQrPngBuffer(ticketCode) {
  const payload = buildQrPayload(ticketCode);
  return QRCode.toBuffer(payload, {
    type: 'png',
    width: 240,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}

async function generateQrDataUrl(ticketCode) {
  const payload = buildQrPayload(ticketCode);
  return QRCode.toDataURL(payload, {
    width: 220,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
}

module.exports = {
  buildQrPayload,
  parseAndVerifyTicketInput,
  generateQrPngBuffer,
  generateQrDataUrl,
};
