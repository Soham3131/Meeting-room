const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// Configure isolated test environment BEFORE loading app modules.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/meeting_room_booking_test';
process.env.JWT_SECRET =
  process.env.TEST_JWT_SECRET || crypto.randomBytes(32).toString('hex');
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173';

const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../scripts/seed');
const { createApp } = require('../app');
const Booking = require('../models/Booking');
const Organisation = require('../models/Organisation');
const User = require('../models/User');
const Room = require('../models/Room');

const FUTURE_DATE_1 = '2028-06-15';
const FUTURE_DATE_2 = '2028-06-16';
const PAST_DATE = '2020-01-10';

async function runTests() {
  const results = [];
  let server;
  let baseUrl;

  async function api(method, path, { token, body } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    return { status: res.status, data: json };
  }

  async function test(name, fn) {
    try {
      await fn();
      results.push({ name, passed: true });
      console.log(`PASS: ${name}`);
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
      console.error(`FAIL: ${name} -> ${err.message}`);
    }
  }

  try {
    await connectDB(process.env.MONGODB_URI);
    await mongoose.connection.dropDatabase();

    // Run seed twice to prove idempotency
    await seedDatabase({ closeConnection: false });
    await seedDatabase({ closeConnection: false });

    const app = createApp();
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}/api`;

    await test('Seed is idempotent (exact org, user, room counts)', async () => {
      assert.equal(await Organisation.countDocuments(), 2);
      assert.equal(await User.countDocuments(), 5);
      assert.equal(await Room.countDocuments(), 4);
    });

    await test('Unique compound partial index exists on Booking', async () => {
      const indexes = await Booking.collection.indexes();
      const partialIdx = indexes.find(
        (idx) =>
          idx.name === 'unique_active_room_date_hour' &&
          idx.unique === true &&
          idx.partialFilterExpression?.status === 'active'
      );
      assert.ok(partialIdx, 'Expected unique_active_room_date_hour index');
    });

    await test('No signup endpoint exists (returns 404)', async () => {
      const res = await api('POST', '/auth/signup', {
        body: { email: 'x@test.com', password: 'Password@1' },
      });
      assert.equal(res.status, 404);
      assert.ok(res.data?.error?.message);
    });

    await test('Missing, invalid, and expired JWTs return 401', async () => {
      const missing = await api('GET', '/rooms');
      assert.equal(missing.status, 401);

      const invalid = await api('GET', '/rooms', { token: 'bad.token.value' });
      assert.equal(invalid.status, 401);

      const expiredToken = jwt.sign(
        { sub: new mongoose.Types.ObjectId().toString() },
        process.env.JWT_SECRET,
        { expiresIn: '-10s' }
      );
      const expired = await api('GET', '/rooms', { token: expiredToken });
      assert.equal(expired.status, 401);
    });

    const loginUser = async (email, password = 'Test@1234') => {
      const res = await api('POST', '/auth/login', {
        body: { email, password },
      });
      assert.equal(res.status, 200);
      assert.ok(res.data.token);
      assert.equal(res.data.user.passwordHash, undefined);
      assert.equal(res.data.user.email, email);
      return res.data;
    };

    let acmeAdmin;
    let acmeAsha;
    let acmeRavi;
    let birchAdmin;
    let birchMeera;

    await test('Invalid login returns 401 with standard error format', async () => {
      const res = await api('POST', '/auth/login', {
        body: { email: 'asha@acme.test', password: 'WrongPassword!' },
      });
      assert.equal(res.status, 401);
      assert.equal(typeof res.data?.error?.message, 'string');
    });

    await test('Acme admin, Acme members, Birch admin, and Birch member can log in', async () => {
      acmeAdmin = await loginUser('admin@acme.test');
      acmeAsha = await loginUser('asha@acme.test');
      acmeRavi = await loginUser('ravi@acme.test');
      birchAdmin = await loginUser('admin@birch.test');
      birchMeera = await loginUser('meera@birch.test');

      assert.equal(acmeAdmin.user.role, 'admin');
      assert.equal(acmeAdmin.user.organisation.name, 'Acme');
      assert.equal(acmeAsha.user.role, 'member');
      assert.equal(birchAdmin.user.role, 'admin');
      assert.equal(birchAdmin.user.organisation.name, 'Birch');
      assert.equal(birchMeera.user.role, 'member');
    });

    let acmeGanga;
    let acmeYamuna;
    let birchGanga;
    let birchKaveri;

    await test('Rooms are strictly isolated per organisation (distinct Ganga rooms)', async () => {
      const acmeRoomsRes = await api('GET', '/rooms', { token: acmeAsha.token });
      const birchRoomsRes = await api('GET', '/rooms', { token: birchMeera.token });

      assert.equal(acmeRoomsRes.status, 200);
      assert.equal(birchRoomsRes.status, 200);

      assert.deepEqual(
        acmeRoomsRes.data.map((r) => r.name),
        ['Ganga', 'Yamuna']
      );
      assert.deepEqual(
        birchRoomsRes.data.map((r) => r.name),
        ['Ganga', 'Kaveri']
      );

      acmeGanga = acmeRoomsRes.data.find((r) => r.name === 'Ganga');
      acmeYamuna = acmeRoomsRes.data.find((r) => r.name === 'Yamuna');
      birchGanga = birchRoomsRes.data.find((r) => r.name === 'Ganga');
      birchKaveri = birchRoomsRes.data.find((r) => r.name === 'Kaveri');

      assert.notEqual(acmeGanga.id, birchGanga.id);
    });

    await test('Acme cannot book Birch room even when spoofing organisationId', async () => {
      const res = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: {
          roomId: birchGanga.id,
          organisationId: birchAdmin.user.organisationId,
          date: FUTURE_DATE_1,
          hour: 10,
          title: 'Cross org attempt',
        },
      });
      assert.equal(res.status, 404);
    });

    await test('Input validations return 400 (title length, date format, hour range, invalid ID)', async () => {
      const badTitle = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: { roomId: acmeGanga.id, date: FUTURE_DATE_1, hour: 10, title: 'Hi' },
      });
      assert.equal(badTitle.status, 400);

      const badHour = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: { roomId: acmeGanga.id, date: FUTURE_DATE_1, hour: 18, title: 'Too late' },
      });
      assert.equal(badHour.status, 400);

      const floatHour = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: { roomId: acmeGanga.id, date: FUTURE_DATE_1, hour: 10.5, title: 'Half hour' },
      });
      assert.equal(floatHour.status, 400);

      const badDate = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: { roomId: acmeGanga.id, date: '2028-02-30', hour: 10, title: 'Invalid calendar' },
      });
      assert.equal(badDate.status, 400);

      const badId = await api('PATCH', '/bookings/not-an-id/cancel', {
        token: acmeAsha.token,
      });
      assert.equal(badId.status, 400);
    });

    await test('Slot that has already started cannot be booked (400)', async () => {
      const res = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: {
          roomId: acmeGanga.id,
          date: PAST_DATE,
          hour: 10,
          title: 'Past meeting',
        },
      });
      assert.equal(res.status, 400);
    });

    let ashaBooking;

    await test('Booking creation succeeds and returns 201; duplicate returns 409', async () => {
      const createRes = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: {
          roomId: acmeGanga.id,
          date: FUTURE_DATE_1,
          hour: 10,
          title: 'Sprint planning',
        },
      });
      assert.equal(createRes.status, 201);
      assert.equal(createRes.data.roomName, 'Ganga');
      assert.equal(createRes.data.bookedBy.email, 'asha@acme.test');
      ashaBooking = createRes.data;

      const dupRes = await api('POST', '/bookings', {
        token: acmeRavi.token,
        body: {
          roomId: acmeGanga.id,
          date: FUTURE_DATE_1,
          hour: 10,
          title: 'Conflicting sync',
        },
      });
      assert.equal(dupRes.status, 409);
      assert.ok(dupRes.data?.error?.message);
    });

    await test('Birch can book its own Ganga room for the exact same date & hour', async () => {
      const birchRes = await api('POST', '/bookings', {
        token: birchMeera.token,
        body: {
          roomId: birchGanga.id,
          date: FUTURE_DATE_1,
          hour: 10,
          title: 'Birch design review',
        },
      });
      assert.equal(birchRes.status, 201);

      const acmeBookings = await api('GET', `/bookings?date=${FUTURE_DATE_1}`, {
        token: acmeAdmin.token,
      });
      assert.equal(acmeBookings.status, 200);
      assert.equal(acmeBookings.data.length, 1);
      assert.equal(acmeBookings.data[0].title, 'Sprint planning');

      const birchBookings = await api('GET', `/bookings?date=${FUTURE_DATE_1}`, {
        token: birchAdmin.token,
      });
      assert.equal(birchBookings.status, 200);
      assert.equal(birchBookings.data.length, 1);
      assert.equal(birchBookings.data[0].title, 'Birch design review');
    });

    await test('Member cannot cancel another member booking (403); Birch cannot cancel Acme booking (404)', async () => {
      const raviTry = await api('PATCH', `/bookings/${ashaBooking.id}/cancel`, {
        token: acmeRavi.token,
      });
      assert.equal(raviTry.status, 403);

      const birchTry = await api('PATCH', `/bookings/${ashaBooking.id}/cancel`, {
        token: birchAdmin.token,
      });
      assert.equal(birchTry.status, 404);
    });

    await test('Admin can cancel another member booking; double cancel returns 409; slot can be re-booked', async () => {
      const cancel1 = await api('PATCH', `/bookings/${ashaBooking.id}/cancel`, {
        token: acmeAdmin.token,
      });
      assert.equal(cancel1.status, 200);
      assert.equal(cancel1.data.status, 'cancelled');

      const cancel2 = await api('PATCH', `/bookings/${ashaBooking.id}/cancel`, {
        token: acmeAdmin.token,
      });
      assert.equal(cancel2.status, 409);

      // Record preserved in database
      const persisted = await Booking.findById(ashaBooking.id).lean();
      assert.equal(persisted.status, 'cancelled');
      assert.ok(persisted.cancelledAt);
      assert.equal(persisted.cancelledBy.toString(), acmeAdmin.user.id);

      // Re-booking the cancelled slot must succeed
      const rebook = await api('POST', '/bookings', {
        token: acmeRavi.token,
        body: {
          roomId: acmeGanga.id,
          date: FUTURE_DATE_1,
          hour: 10,
          title: 'Rebooked slot',
        },
      });
      assert.equal(rebook.status, 201);
    });

    await test('Cancelled bookings filter: invalid status 400, admin sees org, member sees own only, cross-org isolated', async () => {
      const badStatus = await api('GET', `/bookings?date=${FUTURE_DATE_1}&status=invalid`, {
        token: acmeAdmin.token,
      });
      assert.equal(badStatus.status, 400);

      const adminCancelled = await api(
        'GET',
        `/bookings?date=${FUTURE_DATE_1}&status=cancelled`,
        { token: acmeAdmin.token }
      );
      assert.equal(adminCancelled.status, 200);
      assert.equal(adminCancelled.data.length, 1);
      assert.equal(adminCancelled.data[0].id, ashaBooking.id);
      assert.equal(adminCancelled.data[0].status, 'cancelled');
      assert.equal(adminCancelled.data[0].cancelledByUser.email, 'admin@acme.test');

      const ashaCancelled = await api(
        'GET',
        `/bookings?date=${FUTURE_DATE_1}&status=cancelled`,
        { token: acmeAsha.token }
      );
      assert.equal(ashaCancelled.status, 200);
      assert.equal(ashaCancelled.data.length, 1);
      assert.equal(ashaCancelled.data[0].id, ashaBooking.id);

      const raviCancelled = await api(
        'GET',
        `/bookings?date=${FUTURE_DATE_1}&status=cancelled`,
        { token: acmeRavi.token }
      );
      assert.equal(raviCancelled.status, 200);
      assert.equal(raviCancelled.data.length, 0);

      const birchCancelled = await api(
        'GET',
        `/bookings?date=${FUTURE_DATE_1}&status=cancelled`,
        { token: birchAdmin.token }
      );
      assert.equal(birchCancelled.status, 200);
      assert.equal(birchCancelled.data.length, 0);
    });

    await test('Concurrent booking requests: only ONE succeeds (201) and others get 409', async () => {
      const attempts = Array.from({ length: 10 }, (_, idx) =>
        api('POST', '/bookings', {
          token: idx % 2 === 0 ? acmeAsha.token : acmeRavi.token,
          body: {
            roomId: acmeYamuna.id,
            date: FUTURE_DATE_1,
            hour: 14,
            title: `Race attempt ${idx + 1}`,
          },
        })
      );

      const responses = await Promise.all(attempts);
      const created = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      assert.equal(created.length, 1, `Expected 1 success, got ${created.length}`);
      assert.equal(conflicts.length, 9, `Expected 9 conflicts, got ${conflicts.length}`);
    });

    await test('Concurrent cancel requests: only ONE succeeds (200) and others get 409', async () => {
      const createRes = await api('POST', '/bookings', {
        token: acmeAsha.token,
        body: {
          roomId: acmeGanga.id,
          date: FUTURE_DATE_2,
          hour: 11,
          title: 'Cancel race test',
        },
      });
      assert.equal(createRes.status, 201);
      const bookingId = createRes.data.id;

      const responses = await Promise.all([
        api('PATCH', `/bookings/${bookingId}/cancel`, { token: acmeAsha.token }),
        api('PATCH', `/bookings/${bookingId}/cancel`, { token: acmeAdmin.token }),
        api('PATCH', `/bookings/${bookingId}/cancel`, { token: acmeAsha.token }),
      ]);

      const ok = responses.filter((r) => r.status === 200);
      const conflicts = responses.filter((r) => r.status === 409);

      assert.equal(ok.length, 1, `Expected 1 cancel success, got ${ok.length}`);
      assert.equal(conflicts.length, 2, `Expected 2 cancel conflicts, got ${conflicts.length}`);
    });

    await test('Members cannot access usage report (403)', async () => {
      const res = await api(
        'GET',
        `/reports/usage?from=${FUTURE_DATE_1}&to=${FUTURE_DATE_1}`,
        { token: acmeAsha.token }
      );
      assert.equal(res.status, 403);
    });

    await test('Usage report validates date range (400 when from > to)', async () => {
      const res = await api(
        'GET',
        `/reports/usage?from=${FUTURE_DATE_2}&to=${FUTURE_DATE_1}`,
        { token: acmeAdmin.token }
      );
      assert.equal(res.status, 400);
    });

    await test('Usage report counts only active org bookings, includes 0-booking rooms, sorts desc, rounds to 1 decimal', async () => {
      // Create 2 more active bookings in Acme Ganga on FUTURE_DATE_1 -> total 3 active in Ganga (1 cancelled excluded)
      await api('POST', '/bookings', {
        token: acmeAdmin.token,
        body: { roomId: acmeGanga.id, date: FUTURE_DATE_1, hour: 12, title: 'Review 1' },
      });
      await api('POST', '/bookings', {
        token: acmeAdmin.token,
        body: { roomId: acmeGanga.id, date: FUTURE_DATE_1, hour: 13, title: 'Review 2' },
      });

      const report1 = await api(
        'GET',
        `/reports/usage?from=${FUTURE_DATE_1}&to=${FUTURE_DATE_1}`,
        { token: acmeAdmin.token }
      );
      assert.equal(report1.status, 200);
      assert.deepEqual(report1.data, [
        { roomId: acmeGanga.id, roomName: 'Ganga', bookedSlots: 3, utilisation: 33.3 },
        { roomId: acmeYamuna.id, roomName: 'Yamuna', bookedSlots: 1, utilisation: 11.1 },
      ]);

      // Birch report must include Kaveri with 0 bookings and exclude Acme data
      const birchReport = await api(
        'GET',
        `/reports/usage?from=${FUTURE_DATE_1}&to=${FUTURE_DATE_1}`,
        { token: birchAdmin.token }
      );
      assert.equal(birchReport.status, 200);
      assert.deepEqual(birchReport.data, [
        { roomId: birchGanga.id, roomName: 'Ganga', bookedSlots: 1, utilisation: 11.1 },
        { roomId: birchKaveri.id, roomName: 'Kaveri', bookedSlots: 0, utilisation: 0 },
      ]);

      // Multi-day inclusive range (FUTURE_DATE_1..FUTURE_DATE_2 -> 18 available slots per room)
      const rangeReport = await api(
        'GET',
        `/reports/usage?from=${FUTURE_DATE_1}&to=${FUTURE_DATE_2}`,
        { token: acmeAdmin.token }
      );
      assert.equal(rangeReport.status, 200);
      assert.deepEqual(rangeReport.data, [
        { roomId: acmeGanga.id, roomName: 'Ganga', bookedSlots: 3, utilisation: 16.7 },
        { roomId: acmeYamuna.id, roomName: 'Yamuna', bookedSlots: 1, utilisation: 5.6 },
      ]);
    });
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.dropDatabase();
      await disconnectDB();
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${results.length})`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Test runner error:', err);
  process.exit(1);
});
