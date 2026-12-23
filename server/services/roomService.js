const Room = require('../models/Room');

async function getRoomsForOrganisation(organisationId) {
  const rooms = await Room.find({ organisationId })
    .sort({ name: 1 })
    .lean();

  return rooms.map((room) => ({
    id: room._id.toString(),
    name: room.name,
    organisationId: room.organisationId.toString(),
    createdAt: room.createdAt,
  }));
}

module.exports = { getRoomsForOrganisation };
