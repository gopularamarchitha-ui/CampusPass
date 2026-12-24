/**
 * Comprehensive Phase 2 (MongoDB / Mongoose) End-to-End Integration Test Suite
 * Uses mongodb-memory-server for isolated, repeatable testing of all Mongoose schemas,
 * relationships, populate(), GET /api/events query API, invalid ObjectId handling,
 * poster upload, CSV streaming, RBAC, and concurrency-safe registrations.
 */
const assert = require('assert');
const fs = require('fs/promises');
const path = require('path');
const http = require('http');

const serverDir = path.resolve(__dirname, '../server');
const jwt = require(path.resolve(serverDir, 'node_modules/jsonwebtoken'));
const { MongoMemoryServer } = require(path.resolve(serverDir, 'node_modules/mongodb-memory-server'));

process.env.NODE_ENV = 'test';
process.env.DB_PHASE = 'mongodb';
process.env.JWT_SECRET = 'test_jwt_secret_for_phase2_suite_32chars';

const env = require('../server/config/env');
const app = require('../server/app');
const { connectMongoDB, closeMongoDB } = require('../server/database/mongodb/connection');
const { setActivePhase } = require('../server/services/repoFactory');
const { seedMongoDB } = require('../server/database/mongodb/seed');

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex'
);

let baseUrl = '';
let server;
let mongod;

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

  const res = await fetch(`${baseUrl}${endpoint}`, { method, headers, body: payload });
  const contentType = res.headers.get('content-type') || '';
  if (res.status === 204) return { status: 204, data: null, headers: res.headers };
  if (contentType.includes('text/csv')) {
    return { status: res.status, text: await res.text(), headers: res.headers };
  }
  if (contentType.includes('application/pdf')) {
    return { status: res.status, buffer: Buffer.from(await res.arrayBuffer()), headers: res.headers };
  }
  return { status: res.status, data: await res.json(), headers: res.headers };
}

async function runTests() {
  let passed = 0;
  function check(name, fn) {
    return fn().then(() => {
      passed += 1;
      console.log(`  [PASS] ${name}`);
    });
  }

  const dns = require('dns');
  const mongoose = require(path.resolve(serverDir, 'node_modules/mongoose'));
  const useAtlasUri = env.mongoUri && env.mongoUri.includes('mongodb+srv://');
  let uri = env.mongoUri;
  if (useAtlasUri) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    setActivePhase('mongodb');
    const testUri = uri.replace('/college_event_ticketing', '/college_event_ticketing_test');
    await connectMongoDB(testUri);
    await mongoose.connection.dropDatabase();
  } else {
    mongod = await MongoMemoryServer.create();
    uri = mongod.getUri();
    setActivePhase('mongodb');
    await connectMongoDB(uri);
  }
  await seedMongoDB({ closeAfter: false, uri: useAtlasUri ? uri.replace('/college_event_ticketing', '/college_event_ticketing_test') : uri });

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  console.log(`\n[Phase 2 MongoDB Test Suite] Running against ${baseUrl}\n`);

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
    await check('Auth login & register work with MongoDB User model & JWT', async () => {
      const a = await api('POST', '/api/auth/login', {
        body: { email: 'admin@college.edu', password: 'Demo@1234' },
      });
      assert.strictEqual(a.status, 200);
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

      const reg = await api('POST', '/api/auth/register', {
        body: {
          name: 'Mongo Test Student',
          email: 'mongostudent@college.edu',
          password: 'Password123',
          studentId: '24AIML77',
          department: 'AIML',
        },
      });
      assert.strictEqual(reg.status, 201);
      attendee2Token = reg.data.data.token;

      const dup = await api('POST', '/api/auth/register', {
        body: { name: 'Dup', email: 'mongostudent@college.edu', password: 'Password123' },
      });
      assert.strictEqual(dup.status, 409);
    });

    await check('Invalid MongoDB ObjectId returns 400 and missing valid ObjectId returns 404', async () => {
      const badId = await api('GET', '/api/events/not-a-valid-object-id', { token: attendeeToken });
      assert.strictEqual(badId.status, 400);

      const missingId = await api('GET', '/api/events/65f000000000000000000000', { token: attendeeToken });
      assert.strictEqual(missingId.status, 404);
    });

    await check('Clubs & Events CRUD with Mongoose populate() and RBAC ownership', async () => {
      const clubRes = await api('POST', '/api/clubs', {
        token: orgToken,
        body: {
          name: 'MongoDB Cloud Builders',
          description: 'Backend architecture and NoSQL engineering student community.',
          category: 'Technology',
        },
      });
      assert.strictEqual(clubRes.status, 201);
      createdClubId = clubRes.data.data.club.id;
      assert.ok(clubRes.data.data.club.organiserName);

      const evRes = await api('POST', '/api/events', {
        token: orgToken,
        body: {
          clubId: createdClubId,
          title: 'Mongoose Aggregation Workshop',
          description: 'Building scalable query APIs and streams with MongoDB and Node.js.',
          category: 'Workshop',
          venue: 'Block B Auditorium',
          eventDate: '2027-06-15T10:00:00.000Z',
          registrationDeadline: '2027-06-14T23:59:00.000Z',
          status: 'published',
        },
      });
      assert.strictEqual(evRes.status, 201);
      createdEventId = evRes.data.data.event.id;
      assert.strictEqual(evRes.data.data.event.clubName, 'MongoDB Cloud Builders');

      const wrongOrg = await api('PUT', `/api/events/${createdEventId}`, {
        token: org2Token,
        body: { title: 'Unauthorized' },
      });
      assert.strictEqual(wrongOrg.status, 403);
    });

    await check('Poster upload works cleanly in MongoDB phase via fs/promises', async () => {
      const form = new FormData();
      form.append('poster', new Blob([VALID_PNG_BUFFER], { type: 'image/png' }), 'mongo-poster.png');
      const res = await api('POST', `/api/events/${createdEventId}/poster`, {
        token: orgToken,
        body: form,
        isFormData: true,
      });
      assert.strictEqual(res.status, 200);
      uploadedPosterPath = res.data.data.posterPath;
      assert.ok(uploadedPosterPath.startsWith('/uploads/posters/'));
    });

    await check('Ticket types, atomic registration, duplicate & overbooking prevention in MongoDB', async () => {
      const tt = await api('POST', '/api/ticket-types', {
        token: orgToken,
        body: {
          eventId: createdEventId,
          name: 'Regular Pass',
          description: 'Standard entry',
          price: 0,
          quantity: 15,
        },
      });
      assert.strictEqual(tt.status, 201);
      createdTicketId = tt.data.data.ticketType.id;

      const ttLim = await api('POST', '/api/ticket-types', {
        token: orgToken,
        body: {
          eventId: createdEventId,
          name: 'Single Front Row',
          description: '1 seat only',
          price: 250,
          quantity: 1,
        },
      });
      assert.strictEqual(ttLim.status, 201);
      limitedTicketId = ttLim.data.data.ticketType.id;

      const reg = await api('POST', '/api/registrations', {
        token: attendeeToken,
        body: { eventId: createdEventId, ticketTypeId: createdTicketId },
      });
      assert.strictEqual(reg.status, 201);
      createdRegId = reg.data.data.registration.id;
      createdTicketCode = reg.data.data.registration.ticketCode;
      assert.ok(reg.data.data.registration.qrDataUrl.startsWith('data:image/png;base64,'));
      assert.strictEqual(reg.data.data.emailStatus.sent, true);

      const pdfRes = await api('GET', `/api/registrations/${createdRegId}/ticket-pdf`, { token: attendeeToken });
      assert.strictEqual(pdfRes.status, 200);
      assert.strictEqual(pdfRes.buffer.subarray(0, 5).toString('ascii'), '%PDF-');

      const resendRes = await api('POST', `/api/registrations/${createdRegId}/resend-email`, { token: attendeeToken });
      assert.strictEqual(resendRes.status, 200);

      const dup = await api('POST', '/api/registrations', {
        token: attendeeToken,
        body: { eventId: createdEventId, ticketTypeId: createdTicketId },
      });
      assert.strictEqual(dup.status, 409);

      const akash = await api('POST', '/api/auth/login', {
        body: { email: 'akash@college.edu', password: 'Demo@1234' },
      });
      const [r1, r2] = await Promise.all([
        api('POST', '/api/registrations', {
          token: attendee2Token,
          body: { eventId: createdEventId, ticketTypeId: limitedTicketId },
        }),
        api('POST', '/api/registrations', {
          token: akash.data.data.token,
          body: { eventId: createdEventId, ticketTypeId: limitedTicketId },
        }),
      ]);
      assert.deepStrictEqual([r1.status, r2.status].sort(), [201, 409]);
    });

    await check('Check-in workflow, duplicate check-in prevention & stats in MongoDB', async () => {
      const tampered = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: `CP1:${createdTicketCode}:INVALID` },
      });
      assert.strictEqual(tampered.status, 400);

      const ci = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: createdTicketCode, notes: 'Verified ID' },
      });
      assert.strictEqual(ci.status, 201);

      const dupCi = await api('POST', '/api/check-ins', {
        token: orgToken,
        body: { eventId: createdEventId, ticketCode: createdTicketCode },
      });
      assert.strictEqual(dupCi.status, 409);

      const stats = await api('GET', `/api/check-ins/stats/${createdEventId}`, { token: orgToken });
      assert.strictEqual(stats.status, 200);
      assert.strictEqual(stats.data.data.stats.totalCheckedIn, 1);
      assert.strictEqual(stats.data.data.stats.totalConfirmed, 2);
    });

    await check('GET /api/events query API: search, club, category, date-range, sort & pagination', async () => {
      const unauth = await api('GET', '/api/events');
      assert.strictEqual(unauth.status, 401);

      const combined = await api(
        'GET',
        `/api/events?search=AGGREGATION&club=${createdClubId}&category=workshop&startDate=2027-06-01&endDate=2027-06-30&sortBy=seatsLeft&order=desc&page=1&limit=5`,
        { token: attendeeToken }
      );
      assert.strictEqual(combined.status, 200);
      assert.strictEqual(combined.data.data.events.length, 1);
      assert.strictEqual(combined.data.data.events[0].seatsLeft, 14);
      assert.strictEqual(combined.data.meta.pagination.total, 1);
    });

    await check('CSV Stream Export works in MongoDB phase via pipeline()', async () => {
      const csvRes = await api('GET', `/api/events/${createdEventId}/attendees/export`, {
        token: orgToken,
      });
      assert.strictEqual(csvRes.status, 200);
      assert.ok(csvRes.text.includes('Registration ID,Attendee Name'));
      assert.ok(csvRes.text.includes(createdTicketCode));
    });

    if (uploadedPosterPath) {
      await fs.unlink(path.join(serverDir, uploadedPosterPath)).catch(() => {});
    }

    console.log(`\n[SUCCESS] All ${passed} Phase 2 MongoDB test suites passed!\n`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    const mongoose = require(path.resolve(serverDir, 'node_modules/mongoose'));
    if (mongoose.connection.readyState === 1 && mongoose.connection.name === 'college_event_ticketing_test') {
      await mongoose.connection.dropDatabase().catch(() => {});
    }
    await closeMongoDB();
    if (mongod) await mongod.stop();
  }
}

runTests().catch((err) => {
  console.error('\n[FAILED] Phase 2 MongoDB test error:', err);
  process.exit(1);
});
