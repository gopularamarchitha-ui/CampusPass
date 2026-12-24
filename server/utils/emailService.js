/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 * Nodemailer service for automatic digital ticket email delivery with PDF attachment.
 */
const nodemailer = require('nodemailer');
const env = require('../config/env');
const { generateQrPngBuffer } = require('./ticketQr');

let cachedEtherealTransporter = null;

async function getTransporter() {
  if (env.nodeEnv === 'test') {
    return {
      transporter: nodemailer.createTransport({ jsonTransport: true }),
      mode: 'test-json',
    };
  }

  if (env.smtpHost && env.smtpUser && env.smtpPass) {
    return {
      transporter: nodemailer.createTransport({
        host: env.smtpHost,
        port: env.smtpPort,
        secure: env.smtpSecure,
        auth: {
          user: env.smtpUser,
          pass: env.smtpPass,
        },
      }),
      mode: 'smtp',
    };
  }

  // Fallback to Ethereal test inbox for local development when SMTP credentials are not set
  if (!cachedEtherealTransporter) {
    const testAccount = await nodemailer.createTestAccount();
    cachedEtherealTransporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  }
  return { transporter: cachedEtherealTransporter, mode: 'ethereal' };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTicketEmailHtml(registration) {
  const formattedDate = registration.eventDate
    ? new Date(registration.eventDate).toLocaleString()
    : 'TBA';

  return `
    <div style="font-family: Arial, sans-serif; background:#f8faff; padding:24px; color:#0f172a;">
      <div style="max-width:560px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:14px; overflow:hidden;">
        <div style="background:#2563eb; color:#ffffff; padding:20px 24px;">
          <h1 style="margin:0; font-size:20px;">CampusPass Ticket Confirmation</h1>
          <p style="margin:6px 0 0; font-size:13px; opacity:0.92;">Your digital pass is attached as a PDF</p>
        </div>
        <div style="padding:24px;">
          <p style="margin:0 0 14px;">Hi <strong>${escapeHtml(registration.attendeeName)}</strong>,</p>
          <p style="margin:0 0 18px; color:#475569;">
            Your registration for <strong>${escapeHtml(registration.eventTitle)}</strong> is confirmed!
            Show the QR code scanner below (or open the attached PDF ticket) at the event gate for check-in.
          </p>
          <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:16px; margin-bottom:18px; text-align:center;">
            <div style="font-size:12px; color:#475569; text-transform:uppercase; font-weight:700;">Entry QR Code &amp; Ticket ID</div>
            <div style="margin:12px auto;">
              <img
                src="cid:ticket-qr@campuspass"
                alt="QR code for ${escapeHtml(registration.ticketCode)}"
                width="170"
                height="170"
                style="display:block; margin:0 auto; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; padding:6px;"
              />
            </div>
            <div style="font-family:monospace; font-size:20px; font-weight:700; color:#1d4ed8; margin-top:4px;">
              ${escapeHtml(registration.ticketCode)}
            </div>
          </div>
          <table style="width:100%; font-size:14px; border-collapse:collapse;">
            <tr><td style="padding:6px 0; color:#64748b;">Event</td><td style="padding:6px 0; font-weight:600;">${escapeHtml(registration.eventTitle)}</td></tr>
            <tr><td style="padding:6px 0; color:#64748b;">Date</td><td style="padding:6px 0;">${escapeHtml(formattedDate)}</td></tr>
            <tr><td style="padding:6px 0; color:#64748b;">Venue</td><td style="padding:6px 0;">${escapeHtml(registration.eventVenue)}</td></tr>
            <tr><td style="padding:6px 0; color:#64748b;">Ticket Type</td><td style="padding:6px 0;">${escapeHtml(registration.ticketTypeName)}</td></tr>
            <tr><td style="padding:6px 0; color:#64748b;">Status</td><td style="padding:6px 0; color:#065f46; font-weight:700;">Confirmed</td></tr>
          </table>
          <p style="margin:18px 0 0; font-size:12px; color:#64748b;">
            You can also view, download, or resend your ticket anytime from the My Tickets section in your CampusPass dashboard.
          </p>
        </div>
      </div>
    </div>
  `;
}

/**
 * Sends the digital PDF ticket to the attendee's registered email address.
 * Never throws unhandled errors when throwOnError=false so bookings stay safe.
 */
async function sendTicketEmail(registration, pdfBuffer, { throwOnError = false } = {}) {
  try {
    const { transporter, mode } = await getTransporter();
    const fromAddress = env.smtpFrom || env.smtpUser || 'no-reply@campuspass.edu';
    const qrPngBuffer = await generateQrPngBuffer(registration.ticketCode);

    const info = await transporter.sendMail({
      from: `"CampusPass Events" <${fromAddress}>`,
      to: registration.attendeeEmail,
      subject: `Your Ticket & QR Code for ${registration.eventTitle} (${registration.ticketCode})`,
      html: buildTicketEmailHtml(registration),
      attachments: [
        {
          filename: `qr-${registration.ticketCode}.png`,
          content: qrPngBuffer,
          contentType: 'image/png',
          cid: 'ticket-qr@campuspass',
          contentDisposition: 'inline',
        },
        {
          filename: `CampusPass-${registration.ticketCode}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    const previewUrl = mode === 'ethereal' ? nodemailer.getTestMessageUrl(info) : null;
    if (previewUrl) {
      console.log(`[Email Preview] Ticket email for ${registration.attendeeEmail}: ${previewUrl}`);
    }

    const message =
      mode === 'ethereal'
        ? `Test email preview created for ${registration.attendeeEmail} (add SMTP_HOST, SMTP_USER, and SMTP_PASS in .env to send to real Gmail/email inboxes).`
        : `Digital ticket with QR scanner & PDF sent to ${registration.attendeeEmail}.`;

    return {
      sent: true,
      mode,
      messageId: info.messageId,
      previewUrl: previewUrl || null,
      message,
    };
  } catch (err) {
    console.error(`[Email Delivery Error] ${registration.attendeeEmail}:`, err.message);
    if (throwOnError) {
      throw err;
    }
    return {
      sent: false,
      mode: 'failed',
      error: err.message,
      message: 'Booking confirmed, but automatic email delivery failed. You can download your PDF or resend the email from My Tickets.',
    };
  }
}

module.exports = { sendTicketEmail };
