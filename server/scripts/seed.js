const bcrypt = require('bcryptjs');
const { connectDB, disconnectDB } = require('../config/db');
const Organisation = require('../models/Organisation');
const User = require('../models/User');
const Room = require('../models/Room');
const Booking = require('../models/Booking');

const SEED_DATA = [
  {
    name: 'Acme',
    slug: 'acme',
    rooms: ['Ganga', 'Yamuna'],
    users: [
      { name: 'Acme Admin', email: 'admin@acme.test', role: 'admin' },
      { name: 'Asha', email: 'asha@acme.test', role: 'member' },
      { name: 'Ravi', email: 'ravi@acme.test', role: 'member' },
    ],
  },
  {
    name: 'Birch',
    slug: 'birch',
    rooms: ['Ganga', 'Kaveri'],
    users: [
      { name: 'Birch Admin', email: 'admin@birch.test', role: 'admin' },
      { name: 'Meera', email: 'meera@birch.test', role: 'member' },
    ],
  },
];

const INITIAL_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'Test@1234';
const BCRYPT_SALT_ROUNDS = 10;

async function ensureIndexes() {
  await Promise.all([
    Organisation.syncIndexes(),
    User.syncIndexes(),
    Room.syncIndexes(),
    Booking.syncIndexes(),
  ]);
}

async function seedDatabase({ closeConnection = true } = {}) {
  await connectDB();
  await ensureIndexes();

  console.log('Connected to MongoDB and ensured indexes.');

  const passwordHash = await bcrypt.hash(INITIAL_PASSWORD, BCRYPT_SALT_ROUNDS);

  for (const orgData of SEED_DATA) {
    let organisation = await Organisation.findOne({ slug: orgData.slug });
    if (!organisation) {
      organisation = await Organisation.create({
        name: orgData.name,
        slug: orgData.slug,
      });
      console.log(`Created organisation: ${organisation.name} (${organisation.slug})`);
    } else {
      console.log(`Organisation already exists: ${organisation.name} (${organisation.slug})`);
    }

    for (const userData of orgData.users) {
      const normalizedEmail = userData.email.toLowerCase().trim();
      const existingUser = await User.findOne({ email: normalizedEmail });

      if (!existingUser) {
        await User.create({
          name: userData.name,
          email: normalizedEmail,
          passwordHash,
          organisationId: organisation._id,
          role: userData.role,
        });
        console.log(`  Created user: ${normalizedEmail} [${userData.role}]`);
      } else {
        console.log(`  User already exists: ${normalizedEmail} [${existingUser.role}]`);
      }
    }

    for (const roomName of orgData.rooms) {
      const existingRoom = await Room.findOne({
        organisationId: organisation._id,
        name: roomName,
      });

      if (!existingRoom) {
        await Room.create({
          name: roomName,
          organisationId: organisation._id,
        });
        console.log(`  Created room: ${roomName} (${organisation.name})`);
      } else {
        console.log(`  Room already exists: ${roomName} (${organisation.name})`);
      }
    }
  }

  console.log('Seed completed successfully.');

  if (closeConnection) {
    await disconnectDB();
  }
}

if (require.main === module) {
  seedDatabase({ closeConnection: true }).catch(async (err) => {
    console.error('Seed failed:', err.message);
    await disconnectDB();
    process.exit(1);
  });
}

module.exports = { seedDatabase, ensureIndexes, SEED_DATA };
