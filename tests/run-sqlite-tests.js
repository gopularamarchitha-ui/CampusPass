/**
 * Comprehensive Phase 1 (SQLite) End-to-End Integration Test Suite
 * Tests Auth, RBAC, Clubs, Events, Poster Upload (fs/promises), Ticket Types,
 * Registrations (atomic overbooking & duplicate protection), Check-ins,
 * GET /api/events query/filter/sort/pagination, CSV Stream Export, and Error Logging.
 */
const assert = require('assert');
const fs = require('fs/promises');
const path = require('path');
const http = require('http');
const serverDir = path.resolve(__dirname, '../server');
const jwt = require(path.resolve(serverDir, 'node_modules/jsonwebtoken'));
const testDbPath = path.resolve(serverDir, 'database/sqlite/test_phase1.db');

process.env.NODE_ENV = 'test';
process.env.DB_PHASE = 'sqlite';
process.env.JWT_SECRET = 'test_jwt_secret_for_phase1_suite_32chars';

const env = require('../server/config/env');
const app = require('../server/app');
const { connectSQLite, closeSQLite } = require('../server/database/sqlite/connection');
const { setActivePhase } = require('../server/services/repoFactory');
const { seedSQLite } = require('../server/database/sqlite/seed');

// Valid 1x1 PNG buffer (68 bytes)
const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

let baseUrl = '';
let server;

async function api(method, endpoint, { token = null, body = null, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = undefined;
  if (body && !isFormData) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  } else if (body && isFormData) {
    payload = body;
  }

  const res = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: payload,
  });

  const contentType = res.headers.get('content-type') || '';
  if (res.status === 204) {
    return { status: 204, data: null, headers: res.headers };
  }
  if (contentType.includes('text/csv')) {
    const text = await res.text();
    return { status: res.status, text, headers: res.headers };
  }
  if (contentType.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return { status: res.status, buffer: buf, headers: res.headers };
  }
  const json = await res.json();
  return { status: res.status, data: json, headers: res.headers };
}

async function runTests() {
  let passed = 0;
  function check(name, fn) {
    return fn().then(() => {
      passed += 1;
      console.log(`  [PASS] ${name}`);
    });
  }

  await fs.unlink(testDbPath).catch(() => {});
  setActivePhase('sqlite');
  await connectSQLite(testDbPath);
  await seedSQLite({ closeAfter: false });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
  console.log(`\n[Phase 1 SQLite Test Suite] Running against ${baseUrl}\n`);

  let adminToken;
  let orgToken;
  let org2Token;
  let attendeeToken;
  let attendee2Token;
  let createdClubId;
  let createdEventId;
  let createdTicketId;
  let limitedTicketId;
  let createdRegId;
  let createdTicketCode;
  let uploadedPosterPath;

  try {
    // 1. Auth & RBAC Tests (Gollagari Akash Reddy)
    await check('POST /api/auth/login succeeds for seeded Admin, Organiser, Attendee', async () => {
      const a = await api('POST', '/api/auth/login', {
        body: { email: 'admin@college.edu', password: 'Demo@1234' },
      });
      assert.strictEqual(a.status, 200);
      assert.strictEqual(a.data.success, true);
      adminToken = a.data.data.token;

      const o = await api('POST', '/api/auth/login', {
        body: { email: 'organiser@college.edu', password: 'Demo@1234' },
      });
      assert.strictEqual(o.status, 200);
      orgToken = o.data.data.token;

      const o2 = await api('POST', '/api/auth/login', {
        body: { email: 'srisanth.org@college.edu', password: 'Demo@1234' },
      });
      assert.strictEqual(o2.status, 200);
      org2Token = o2.data.data.token;

      const u = await api('POST', '/api/auth/login', {
        body: { email: 'attendee@college.edu', password: 'Demo@1234' },
      });
      assert.strictEqual(u.status, 200);
      attendeeToken = u.data.data.token;
    });

    await check('POST /api/auth/register creates attendee and rejects duplicate email (409)', async () => {
      const reg = await api('POST', '/api/auth/register', {
        body: {
          name: 'Test Student',
          email: 'newstudent@college.edu',
          password: 'Password123',
          role: 'attendee',
          studentId: '24AIML99',
          department: 'AIML',
        },
      });
      assert.strictEqual(reg.status, 201);
      attendee2Token = reg.data.data.token;

      const dup = await api('POST', '/api/auth/register', {
        body: {
          name: 'Dup Student',
          email: 'newstudent@college.edu',
          password: 'Password123',
        },
      });
      assert.strictEqual(dup.status, 409);
    });

    await check('Auth rejects missing JWT (401), expired JWT (401), and wrong password (401)', async () => {
      const noTok = await api('GET', '/api/auth/me');
      assert.strictEqual(noTok.status, 401);

      const expiredTok = jwt.sign({ id: '1', role: 'attendee' }, env.jwtSecret, { expiresIn: '-10s' });
      const exp = await api('GET', '/api/auth/me', { token: expiredTok });
      assert.strictEqual(exp.status, 401);

      const badPw = await api('POST', '/api/auth/login', {
        body: { email: 'attendee@college.edu', password: 'WrongPassword' },
      });
      assert.strictEqual(badPw.status, 401);

      const gConfig = await api('GET', '/api/auth/google-config');
      assert.strictEqual(gConfig.status, 200);
      assert.strictEqual(typeof gConfig.data.data.enabled, 'boolean');

      const gMissingCred = await api('POST', '/api/auth/google', { body: {} });
      assert.strictEqual(gMissingCred.status, 400);

      const gUnconfiguredOrInvalid = await api('POST', '/api/auth/google', {
        body: { credential: 'fake-google-token' },
      });
      assert.ok([401, 503].includes(gUnconfiguredOrInvalid.status));
    });

    await check('RBAC rejects attendee accessing admin /api/users (403) and allows admin (200)', async () => {
      const forbidden = await api('GET', '/api/users', { token: attendeeToken });
      assert.strictEqual(forbidden.status, 403);

      const ok = await api('GET', '/api/users', { token: adminToken });
      assert.strictEqual(ok.status, 200);
      assert.ok(ok.data.data.users.length >= 6);
    });

    // 2. Clubs & Events + Poster Upload (Gongupally Spandana)
    await check('Clubs CRUD & RBAC ownership checks', async () => {
      const forbiddenClub = await api('POST', '/api/clubs', {
        token: attendeeToken,
        body: { name: 'Illegal Club', description: 'Should fail RBAC', category: 'Tech' },
      });
      assert.strictEqual(forbiddenClub.status, 403);

      const created = await api('POST', '/api/clubs', {
        token: orgToken,
        body: {
          name: 'Data Science Guild',
          description: 'College analytics, Kaggle competitions, and visualization society.',
          category: 'Technology',
        },
      });
      assert.strictEqual(created.status, 201);
      createdClubId = created.data.data.club.id;
      assert.ok(created.data.data.club.organiserName);

      // Another organiser cannot update org1's club
      const wrongOrg = await api('PUT', `/api/clubs/${createdClubId}`, {
        token: org2Token,
        body: { category: 'Hacked' },
      });
      assert.strictEqual(wrongOrg.status, 403);
    });

    await check('Events CRUD, validation (400), and ownership enforcement (403)', async () => {
      const invalidDate = await api('POST', '/api/events', {
        token: orgToken,
        body: {
          clubId: createdClubId,
          title: 'Invalid Deadline Event',
          description: 'Deadline after event date should fail validation.',
          category: 'Workshop',
          venue: 'Room 101',
          eventDate: '2027-04-10T10:00:00.000Z',
          registrationDeadline: '2027-04-12T10:00:00.000Z',
        },
      });
      assert.strictEqual(invalidDate.status, 400);

      const ev = await api('POST', '/api/events', {
        token: orgToken,
        body: {
          clubId: createdClubId,
          title: 'SQLite & Streams Masterclass',
          description: 'Deep dive into relational SQLite constraints and Node.js stream pipelines.',
          category: 'Workshop',
          venue: 'Seminar Hall 1',
          eventDate: '2027-04-20T10:00:00.000Z',
          registrationDeadline: '2027-04-19T23:59:00.000Z',
          status: 'published',
        },
      });
      assert.strictEqual(ev.status, 201);
      createdEventId = ev.data.data.event.id;

      const wrongOrgUpdate = await api('PUT', `/api/events/${createdEventId}`, {
        token: org2Token,
        body: { title: 'Unauthorized Edit' },
      });
      assert.strictEqual(wrongOrgUpdate.status, 403);
    });

    await check('Poster upload validates MIME/size and saves PNG via fs/promises', async () => {
      // Invalid text file
      const badForm = new FormData();
      badForm.append('poster', new Blob(['not an image'], { type: 'text/plain' }), 'evil.txt');
      const badRes = await api('POST', `/api/events/${createdEventId}/poster`, {
        token: orgToken,
        body: badForm,
        isFormData: true,
      });
      assert.strictEqual(badRes.status, 400);

      // Oversized (>2MB)
      const bigForm = new FormData();
      const bigBuf = Buffer.concat([VALID_PNG_BUFFER, Buffer.alloc(2.5 * 1024 * 1024)]);
      bigForm.append('poster', new Blob([bigBuf], { type: 'image/png' }), 'big.png');
      const bigRes = await api('POST', `/api/events/${createdEventId}/poster`, {
        token: orgToken,
        body: bigForm,
        isFormData: true,
      });
      assert.strictEqual(bigRes.status, 400);

      // Valid PNG
      const goodForm = new FormData();
      goodForm.append('poster', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'poster.png');
      const goodRes = await api('POST', `/api/events/${createdEventId}/poster`, {
        token: orgToken,
        body: goodForm,
        isFormData: true,
      });
      assert.strictEqual(goodRes.status, 200);
      uploadedPosterPath = goodRes.data.data.posterPath;
      assert.ok(uploadedPosterPath.startsWith('/uploads/posters/'));

      const diskFile = path.join(serverDir, uploadedPosterPath);
      const stat = await fs.stat(diskFile);
      assert.ok(stat.size > 0);
    });

    // 3. Ticket Types & Registrations (Gopularam Architha)
    await check('Ticket types CRUD, registration creation, duplicate & atomic overbooking prevention', async () => {
      const tt = await api('POST', '/api/ticket-types', {
        token: orgToken,
        body: {
          eventId: createdEventId,
          name: 'General Seat',
          description: 'Standard auditorium pass',
          price: 0,
          quantity: 10,
        },
      });
      assert.strictEqual(tt.status, 201);
      createdTicketId = tt.data.data.ticketType.id;

      const ttLim = await api('POST', '/api/ticket-types', {
        token: orgToken,
        body: {
          eventId: createdEventId,
          name: 'Single VIP Seat',
          description: 'Only 1 seat available',
          price: 200,
          quantity: 1,
        },
      });
      assert.strictEqual(ttLim.status, 201);
      limitedTicketId = ttLim.data.data.ticketType.id;

      // Attendee 1 registers for General Seat
      const reg = await api('POST', '/api/registrations', {
        token: attendeeToken,
        body: { eventId: createdEventId, ticketTypeId: createdTicketId },
      });
      assert.strictEqual(reg.status, 201);
      createdRegId = reg.data.data.registration.id;
      createdTicketCode = reg.data.data.registration.ticketCode;
      const createdQrPayload = reg.data.data.registration.qrPayload;
      assert.ok(createdTicketCode.startsWith('TKT-'));
      assert.ok(createdQrPayload.startsWith(`CP1:${createdTicketCode}:`));
      assert.ok(reg.data.data.registration.qrDataUrl.startsWith('data:image/png;base64,'));
      assert.strictEqual(reg.data.data.emailStatus.sent, true);

      // PDF ticket download & email resend with strict ownership enforcement
      const pdfRes = await api('GET', `/api/registrations/${createdRegId}/ticket-pdf`, { token: attendeeToken });
      assert.strictEqual(pdfRes.status, 200);
      assert.ok(pdfRes.headers.get('content-type').includes('application/pdf'));
      assert.strictEqual(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-');

      const forbiddenPdf = await api('GET', `/api/registrations/${createdRegId}/ticket-pdf`, { token: attendee2Token });
      assert.strictEqual(forbiddenPdf.status, 403);

      const resendRes = await api('POST', `/api/registrations/${createdRegId}/resend-email`, { token: attendeeToken });
      assert.strictEqual(resendRes.status, 200);
      assert.strictEqual(resendRes.data.data.emailStatus.sent, true);

      const forbiddenResend = await api('POST', `/api/registrations/${createdRegId}/resend-email`, { token: attendee2Token });
      assert.strictEqual(forbiddenResend.status, 403);

      // Duplicate registration prevented (409)
      const dupReg = await api('POST', '/api/registrations', {
        token: attendeeToken,
        body: { eventId: createdEventId, ticketTypeId: createdTicketId },
      });
      assert.strictEqual(dupReg.status, 409);

      // Attendee 2 cannot read Attendee 1's registration (403)
      const crossView = await api('GET', `/api/registrations/${createdRegId}`, { token: attendee2Token });
      assert.strictEqual(crossView.status, 403);

      // Concurrent registration race on Single VIP Seat (quantity=1)
      const orgUserLogin = await api('POST', '/api/auth/login', {
        body: { email: 'akash@college.edu', password: 'Demo@1234' },
      });
      const akashToken = orgUserLogin.data.data.token;

      const [r1, r2] = await Promise.all([
        api('POST', '/api/registrations', {
          token: attendee2Token,
          body: { eventId: createdEventId, ticketTypeId: limitedTicketId },
        }),
        api('POST', '/api/registrations', {
          token: akashToken,
          body: { eventId: createdEventId, ticketTypeId: limitedTicketId },
        }),
      ]);
      const statuses = [r1.status, r2.status].sort();
      assert.deepStrictEqual(statuses, [201, 409]);
    });

    // 4. Check-ins (Gunukuntla Srisanth Reddy)
    await check('Check-in workflow verifies ticket, blocks invalid/duplicate/attendee, computes stats', async () => {
      const forbiddenCheckIn = await api('POST', '/api/check-ins', {
        token: attendeeToken,
        body: { eventId: createdEventId, ticketCode: createdTicketCode },
      });
      assert.strictEqual(forbiddenCheckIn.status, 403);

      const invalidCode = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: 'TKT-FAKE-0000' },
      });
      assert.strictEqual(invalidCode.status, 404);

      const tamperedQr = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: `CP1:${createdTicketCode}:BADSIGNATURE` },
      });
      assert.strictEqual(tamperedQr.status, 400);

      const okCheckIn = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: createdTicketCode, notes: 'Gate A scan' },
      });
      assert.strictEqual(okCheckIn.status, 201);

      const dupCheckIn = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: createdTicketCode },
      });
      assert.strictEqual(dupCheckIn.status, 409);

      const stats = await api('GET', `/api/check-ins/stats/${createdEventId}`, { token: orgToken });
      assert.strictEqual(stats.status, 200);
      assert.strictEqual(stats.data.data.stats.totalCheckedIn, 1);
      assert.strictEqual(stats.data.data.stats.totalConfirmed, 2);
    });

    // 5. GET /api/events Query API & CSV Stream Export (Jayavarapu Navya Sree)
    await check('GET /api/events enforces JWT and supports search, filter, sort, pagination & validation', async () => {
      const unauth = await api('GET', '/api/events');
      assert.strictEqual(unauth.status, 401);

      const searchRes = await api('GET', '/api/events?search=sqlite&category=Workshop&sortBy=seatsLeft&order=asc&page=1&limit=5', {
        token: attendeeToken,
      });
      assert.strictEqual(searchRes.status, 200);
      assert.ok(searchRes.data.data.events.some((e) => e.id === createdEventId));
      assert.ok(searchRes.data.meta.pagination.total >= 1);

      const badSort = await api('GET', '/api/events?sortBy=invalidField', { token: attendeeToken });
      assert.strictEqual(badSort.status, 400);

      const badDates = await api('GET', '/api/events?startDate=2027-05-10&endDate=2027-05-01', {
        token: attendeeToken,
      });
      assert.strictEqual(badDates.status, 400);
    });

    await check('GET /api/events/:eventId/attendees/export streams CSV via pipeline() & handles empty events', async () => {
      const forbiddenExport = await api('GET', `/api/events/${createdEventId}/attendees/export`, {
        token: attendeeToken,
      });
      assert.strictEqual(forbiddenExport.status, 403);

      const csvRes = await api('GET', `/api/events/${createdEventId}/attendees/export`, {
        token: orgToken,
      });
      assert.strictEqual(csvRes.status, 200);
      assert.ok(csvRes.headers.get('content-type').includes('text/csv'));
      assert.ok(csvRes.text.includes('Registration ID,Attendee Name'));
      assert.ok(csvRes.text.includes(createdTicketCode));
      assert.ok(csvRes.text.includes('Checked In'));

      // Empty event CSV export should still stream header cleanly
      const emptyEv = await api('POST', '/api/events', {
        token: orgToken,
        body: {
          clubId: createdClubId,
          title: 'Zero Attendee Event',
          description: 'Testing empty attendee CSV stream handling.',
          category: 'Seminar',
          venue: 'Hall B',
          eventDate: '2027-05-01T10:00:00.000Z',
          registrationDeadline: '2027-04-30T10:00:00.000Z',
          status: 'published',
        },
      });
      const emptyCsv = await api('GET', `/api/events/${emptyEv.data.data.event.id}/attendees/export`, {
        token: orgToken,
      });
      assert.strictEqual(emptyCsv.status, 200);
      assert.ok(emptyCsv.text.startsWith('Registration ID,Attendee Name'));
    });

    await check('Logs access.log and error.log files are written on disk', async () => {
      const accessLog = await fs.readFile(path.join(serverDir, 'logs/access.log'), 'utf8');
      const errorLog = await fs.readFile(path.join(serverDir, 'logs/error.log'), 'utf8');
      assert.ok(accessLog.length > 0);
      assert.ok(errorLog.length > 0);
    });

    // Cleanup uploaded test poster
    if (uploadedPosterPath) {
      await fs.unlink(path.join(serverDir, uploadedPosterPath)).catch(() => {});
    }

    console.log(`\n[SUCCESS] All ${passed} Phase 1 SQLite test suites passed!\n`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await closeSQLite();
    await fs.unlink(testDbPath).catch(() => {});
  }
}

runTests().catch((err) => {
  console.error('\n[FAILED] Phase 1 SQLite test error:', err);
  process.exit(1);
});
