/**
 * Module Owner: Jayavarapu Navya Sree (Routes, Frontend & Integration)
 * Nodemailer service for automatic digital ticket email delivery with PDF attachment.
 */
const nodemailer = require('nodemailer');
const env = require('../config/env');
const { generateQrPngBuffer } = require('./ticketQr');
const { logError } = require('./logger');

let cachedEtherealTransporter = null;

const PLACEHOLDER_VALUES = new Set([
  'your_email@gmail.com',
  'your_16_char_app_password',
  'your_16_char_gmail_app_password',
  'replace_with_gmail_app_password',
  'your_brevo_api_key',
]);

function hasBrevoConfigured() {
  return Boolean(env.brevoApiKey) && !PLACEHOLDER_VALUES.has(env.brevoApiKey.toLowerCase());
}

function validateSmtpConfig() {
  const missing = [];
  const errors = [];

  if (!env.smtpHost) {
    missing.push('SMTP_HOST');
    errors.push('SMTP_HOST is required (e.g., smtp.gmail.com).');
  }
  if (!Number.isInteger(env.smtpPort) || env.smtpPort <= 0) {
    missing.push('SMTP_PORT');
    errors.push('SMTP_PORT must be a valid port number (e.g., 587).');
  }
  if (!env.smtpUser || PLACEHOLDER_VALUES.has(env.smtpUser.toLowerCase())) {
    missing.push('SMTP_USER');
    errors.push('SMTP_USER must be set to your real Gmail address.');
  } else if (!env.smtpUser.includes('@')) {
    errors.push('SMTP_USER must be a valid email address.');
  }
  if (!env.smtpPass || PLACEHOLDER_VALUES.has(env.smtpPass.toLowerCase())) {
    missing.push('SMTP_PASS');
    errors.push('SMTP_PASS must be set to your 16-character Gmail App Password.');
  }

  return {
    configured: missing.length === 0 && errors.length === 0,
    missing,
    errors,
  };
}

function logSmtpStartupStatus() {
  if (env.nodeEnv === 'test') return;

  if (env.useEtherealTest && env.nodeEnv !== 'production') {
    console.log('[Email] Explicit Ethereal test mode enabled (USE_ETHEREAL_TEST=true).');
    return;
  }

  if (hasBrevoConfigured()) {
    const senderEmail = env.smtpFrom || env.smtpUser || '(missing sender email)';
    console.log(`[Email] Brevo HTTPS email API ready (sender: ${senderEmail})`);
    return;
  }

  const validation = validateSmtpConfig();
  if (validation.configured) {
    console.log(`[Email] Gmail/SMTP configured: ${env.smtpHost}:${env.smtpPort} (${env.smtpUser})`);
  } else {
    console.warn(
      `[Email Warning] Real SMTP email is not configured (${validation.errors.join(' ')})`
    );
  }
}

async function getTransporter() {
  if (env.nodeEnv === 'test') {
    return {
      transporter: nodemailer.createTransport({ jsonTransport: true }),
      mode: 'test-json',
    };
  }

  // Optional dev-only Ethereal mode ONLY when explicitly enabled by USE_ETHEREAL_TEST=true
  if (env.useEtherealTest && env.nodeEnv !== 'production') {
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

  const validation = validateSmtpConfig();
  if (!validation.configured) {
    const configErr = new Error(
      `Gmail SMTP is not configured in .env (${validation.errors.join(' ')})`
    );
    configErr.isSmtpConfigError = true;
    throw configErr;
  }

  return {
    transporter: nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpSecure,
      requireTLS: env.smtpPort === 587 && !env.smtpSecure,
      family: 4,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    }),
    mode: 'smtp',
  };
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTicketEmailHtml(registration, { includeInlineCid = true } = {}) {
  const formattedDate = registration.eventDate
    ? new Date(registration.eventDate).toLocaleString()
    : 'TBA';

  const qrBlock = includeInlineCid
    ? `
            <div style="margin:12px auto;">
              <img
                src="cid:ticket-qr@campuspass"
                alt="QR code for ${escapeHtml(registration.ticketCode)}"
                width="170"
                height="170"
                style="display:block; margin:0 auto; border-radius:8px; border:1px solid #cbd5e1; background:#ffffff; padding:6px;"
              />
            </div>`
    : `<p style="margin:10px 0 4px; font-size:13px; color:#334155;">Your scannable QR code PNG and PDF ticket are attached to this email.</p>`;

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
            Present your QR code or Ticket ID at the event gate for fast check-in.
          </p>
          <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:16px; margin-bottom:18px; text-align:center;">
            <div style="font-size:12px; color:#475569; text-transform:uppercase; font-weight:700;">Entry QR Code &amp; Ticket ID</div>
            ${qrBlock}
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

async function sendViaBrevoApi(registration, pdfBuffer, qrPngBuffer) {
  const senderEmail = env.smtpFrom || env.smtpUser;
  if (!senderEmail || !senderEmail.includes('@') || PLACEHOLDER_VALUES.has(senderEmail.toLowerCase())) {
    const err = new Error('Set SMTP_FROM or SMTP_USER to your Brevo-verified sender email address.');
    err.isSmtpConfigError = true;
    throw err;
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': env.brevoApiKey,
    },
    body: JSON.stringify({
      sender: { name: 'CampusPass Events', email: senderEmail },
      to: [{ email: registration.attendeeEmail, name: registration.attendeeName || registration.attendeeEmail }],
      subject: `Your Ticket & QR Code for ${registration.eventTitle} (${registration.ticketCode})`,
      htmlContent: buildTicketEmailHtml(registration, { includeInlineCid: false }),
      attachment: [
        {
          name: `CampusPass-${registration.ticketCode}.pdf`,
          content: pdfBuffer.toString('base64'),
        },
        {
          name: `CampusPass-QR-${registration.ticketCode}.png`,
          content: qrPngBuffer.toString('base64'),
        },
      ],
    }),
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Brevo API error (${response.status}): ${data.message || response.statusText}`);
  }

  return {
    sent: true,
    mode: 'brevo',
    messageId: data.messageId || null,
    previewUrl: null,
    message: `Ticket booked and email sent successfully to ${registration.attendeeEmail}.`,
  };
}

/**
 * Sends the digital PDF ticket to the attendee's registered email address.
 * Uses Brevo HTTPS API (port 443) when BREVO_API_KEY is set (for hosts like Render Free Tier that block SMTP),
 * otherwise uses Nodemailer Gmail SMTP.
 */
async function sendTicketEmail(registration, pdfBuffer, { throwOnError = false, req = null } = {}) {
  try {
    const qrPngBuffer = await generateQrPngBuffer(registration.ticketCode);

    if (env.nodeEnv !== 'test' && !(env.useEtherealTest && env.nodeEnv !== 'production') && hasBrevoConfigured()) {
      return await sendViaBrevoApi(registration, pdfBuffer, qrPngBuffer);
    }

    const { transporter, mode } = await getTransporter();
    const fromAddress = env.smtpFrom || env.smtpUser || 'no-reply@campuspass.edu';

    const info = await transporter.sendMail({
      from: `"CampusPass Events" <${fromAddress}>`,
      to: registration.attendeeEmail,
      subject: `Your Ticket & QR Code for ${registration.eventTitle} (${registration.ticketCode})`,
      html: buildTicketEmailHtml(registration, { includeInlineCid: true }),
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
      console.log(`[Email Dev Preview] Ticket email for ${registration.attendeeEmail}: ${previewUrl}`);
    }

    const message =
      mode === 'ethereal'
        ? `Explicit Ethereal dev test email sent for ${registration.attendeeEmail}.`
        : mode === 'test-json'
        ? `Digital ticket PDF email queued for ${registration.attendeeEmail}.`
        : `Ticket booked and email sent successfully to ${registration.attendeeEmail}.`;

    return {
      sent: true,
      mode,
      messageId: info.messageId,
      previewUrl: previewUrl || null,
      message,
    };
  } catch (err) {
    console.error(`[Email Delivery Error] ${registration.attendeeEmail}:`, err.message);
    await logError(
      {
        statusCode: err.isSmtpConfigError ? 500 : 502,
        message: `Email delivery failed for ${registration.attendeeEmail} (${registration.ticketCode}): ${err.message}`,
        stack: err.stack,
      },
      req
    );
    if (throwOnError) {
      throw err;
    }
    return {
      sent: false,
      mode: err.isSmtpConfigError ? 'unconfigured' : 'failed',
      error: err.message,
      message: 'Ticket booked, but email delivery failed. You can download your PDF or resend the email.',
    };
  }
}

module.exports = { sendTicketEmail, validateSmtpConfig, logSmtpStartupStatus };
