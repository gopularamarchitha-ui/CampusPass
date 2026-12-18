/**
 * SQLite Phase 1 Seed Script (Idempotent).
 * Populates demo users (Admin, Organisers, Attendees), Clubs, Events, Ticket Types, Registrations & Check-ins.
 */
const bcrypt = require('bcrypt');
const { connectSQLite, closeSQLite } = require('./connection');
const repos = require('./repositories');

async function seedSQLite({ closeAfter = true } = {}) {
  const db = await connectSQLite();
  const existingUsers = await repos.users.countAll();
  if (existingUsers > 0) {
    console.log('[Seed SQLite] Database already contains data. Skipping seed.');
    if (closeAfter) await closeSQLite();
    return;
  }

  const demoPassword = await bcrypt.hash('Demo@1234', 10);

  const admin = await repos.users.create({
    name: 'Dr. Ananya Rao (Admin)',
    email: 'admin@college.edu',
    passwordHash: demoPassword,
    role: 'admin',
    studentId: 'FAC-001',
    department: 'AIML',
  });

  const orgTech = await repos.users.create({
    name: 'Gongupally Spandana',
    email: 'organiser@college.edu',
    passwordHash: demoPassword,
    role: 'organiser',
    studentId: '24AIML02',
    department: 'AIML',
  });

  const orgCulture = await repos.users.create({
    name: 'Gunukuntla Srisanth Reddy',
    email: 'srisanth.org@college.edu',
    passwordHash: demoPassword,
    role: 'organiser',
    studentId: '24AIML04',
    department: 'AIML',
  });

  const attendee1 = await repos.users.create({
    name: 'Gopularam Architha',
    email: 'attendee@college.edu',
    passwordHash: demoPassword,
    role: 'attendee',
    studentId: '24AIML03',
    department: 'AIML',
  });

  const attendee2 = await repos.users.create({
    name: 'Gollagari Akash Reddy',
    email: 'akash@college.edu',
    passwordHash: demoPassword,
    role: 'attendee',
    studentId: '24AIML01',
    department: 'AIML',
  });

  const attendee3 = await repos.users.create({
    name: 'Jayavarapu Navya Sree',
    email: 'navya@college.edu',
    passwordHash: demoPassword,
    role: 'attendee',
    studentId: '24AIML05',
    department: 'AIML',
  });

  const aiClub = await repos.clubs.create({
    name: 'AIML Innovation Club',
    description: 'Student-led artificial intelligence, machine learning, and hackathons society.',
    category: 'Technology',
    organiserId: orgTech.id,
  });

  const roboticsClub = await repos.clubs.create({
    name: 'Campus Robotics & IoT Guild',
    description: 'Hands-on embedded systems, drones, and automation builders community.',
    category: 'Engineering',
    organiserId: orgTech.id,
  });

  const culturalClub = await repos.clubs.create({
    name: 'Spectrum Cultural Collective',
    description: 'Music, drama, photography, and annual college fest organisers.',
    category: 'Cultural',
    organiserId: orgCulture.id,
  });

  const event1 = await repos.events.create({
    clubId: aiClub.id,
    createdBy: orgTech.id,
    title: 'GenAI & RAG Bootcamp 2027',
    description: 'Hands-on full-day workshop building retrieval-augmented generation applications with Node.js and vector stores.',
    category: 'Workshop',
    venue: 'Main Auditorium, Block A',
    eventDate: '2027-02-15T10:00:00.000Z',
    registrationDeadline: '2027-02-14T23:59:00.000Z',
    status: 'published',
  });

  const event2 = await repos.events.create({
    clubId: roboticsClub.id,
    createdBy: orgTech.id,
    title: 'Autonomous Line-Follower Hackathon',
    description: '24-hour hardware and firmware challenge to design high-speed sensor-guided robots.',
    category: 'Hackathon',
    venue: 'Robotics Lab, Block C',
    eventDate: '2027-03-05T09:00:00.000Z',
    registrationDeadline: '2027-03-03T18:00:00.000Z',
    status: 'published',
  });

  const event3 = await repos.events.create({
    clubId: culturalClub.id,
    createdBy: orgCulture.id,
    title: 'Annual Acoustic Night & Open Mic',
    description: 'Evening showcase of student bands, solo vocalists, and spoken-word performers.',
    category: 'Cultural',
    venue: 'Open Air Amphitheatre',
    eventDate: '2027-02-22T17:30:00.000Z',
    registrationDeadline: '2027-02-22T12:00:00.000Z',
    status: 'published',
  });

  const event4 = await repos.events.create({
    clubId: aiClub.id,
    createdBy: orgTech.id,
    title: 'Cloud Architecture & DevOps Seminar',
    description: 'Industry guest session covering CI/CD pipelines, containers, and observability.',
    category: 'Seminar',
    venue: 'Seminar Hall 204',
    eventDate: '2027-03-18T14:00:00.000Z',
    registrationDeadline: '2027-03-17T20:00:00.000Z',
    status: 'draft',
  });

  const tt1 = await repos.ticketTypes.create({
    eventId: event1.id,
    name: 'Student Free Pass',
    description: 'Complimentary entry for AIML and CSE students with valid ID.',
    price: 0,
    quantity: 80,
  });

  const tt2 = await repos.ticketTypes.create({
    eventId: event1.id,
    name: 'Workshop Kit Pass',
    description: 'Includes printed handbook and lab compute credits.',
    price: 150,
    quantity: 20,
  });

  const tt3 = await repos.ticketTypes.create({
    eventId: event2.id,
    name: 'Team Entry Pass',
    description: 'Standard hackathon floor seat.',
    price: 100,
    quantity: 40,
  });

  const tt4 = await repos.ticketTypes.create({
    eventId: event3.id,
    name: 'General Admission',
    description: 'Amphitheatre seating.',
    price: 50,
    quantity: 120,
  });

  await repos.ticketTypes.create({
    eventId: event4.id,
    name: 'Early Bird',
    description: 'Draft seminar seat.',
    price: 0,
    quantity: 50,
  });

  const reg1 = await repos.registrations.createAtomic({
    eventId: event1.id,
    ticketTypeId: tt1.id,
    userId: attendee1.id,
  });

  await repos.registrations.createAtomic({
    eventId: event1.id,
    ticketTypeId: tt2.id,
    userId: attendee2.id,
  });

  await repos.registrations.createAtomic({
    eventId: event2.id,
    ticketTypeId: tt3.id,
    userId: attendee3.id,
  });

  await repos.registrations.createAtomic({
    eventId: event3.id,
    ticketTypeId: tt4.id,
    userId: attendee1.id,
  });

  await repos.checkIns.create({
    registrationId: reg1.id,
    eventId: event1.id,
    checkedInBy: orgTech.id,
    notes: 'Verified student ID at main gate',
  });

  console.log('[Seed SQLite] Seeded Admin, Organisers, Attendees, Clubs, Events, TicketTypes, Registrations, Check-ins.');
  if (closeAfter) {
    await closeSQLite();
  }
  return { admin, orgTech, orgCulture, attendee1, attendee2, attendee3, db };
}

if (require.main === module) {
  seedSQLite({ closeAfter: true })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Seed SQLite Error]', err);
      process.exit(1);
    });
}

module.exports = { seedSQLite };
